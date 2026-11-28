#!/usr/bin/env python3
"""
Chatbot offline rápido para ferretería:
  1. Búsqueda secuencial en SQLite (~2 ms) con sinónimos/errores comunes de mostrador.
  2. Guardrails en Python para 0 hits y sin stock (0.00s, 0% alucinación).
  3. Ollama local (llama3.2:3b) elige SOLO los códigos que sirven según el uso
     (pocos tokens = muy rápido) y el chatbot arma la respuesta limpia con datos reales de la BD.

Sin dependencias externas: solo librería estándar de Python + Ollama local.
"""

import argparse
import json
import re
import sqlite3
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

DB_PATH = Path(__file__).parent / "ferreteria.db"
OLLAMA_URL = "http://127.0.0.1:11434/api/chat"
DEFAULT_MODEL = "llama3.2:3b"

STOPWORDS = {
    "a", "al", "algo", "ante", "asi", "buenas", "che", "como", "con", "cosa",
    "cosito", "coso", "cual", "de", "del", "donde", "el", "ella", "en", "es",
    "esa", "ese", "eso", "esta", "este", "esto", "hay", "hola", "la", "las",
    "le", "lo", "los", "me", "mi", "necesito", "no", "o", "para", "pero",
    "por", "que", "quiero", "rompio", "se", "si", "sin", "sobre", "su", "te",
    "tenes", "tengo", "tenia", "tipo", "tu", "un", "una", "unas", "uno",
    "unos", "venden", "ver", "y", "ya",
}

# Sinónimos y errores de escritura frecuentes de mostrador (0 ms, determinístico)
SINONIMOS = {
    "moladora": ["amoladora"],
    "palo": ["cabo", "mango"],
    "mango": ["cabo"],
    "fierro": ["hierro", "metal"],
    "gotera": ["cuerito", "canilla", "teflon", "sellador"],
    "pierde": ["gotera", "cuerito", "teflon", "sellador"],
    "enchufe": ["tomacorriente"],
    "foco": ["lampara", "led"],
    "broca": ["mecha"],
    "sierrita": ["sierra"],
    "pegar": ["pegamento", "adhesivo"],
    "agujero": ["enduido", "tarugo", "mecha"],
}


def normalizar(texto: str) -> str:
    texto = texto.lower().strip()
    texto = unicodedata.normalize("NFD", texto)
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    texto = re.sub(r"[^a-z0-9/\s]", " ", texto)
    return re.sub(r"\s+", " ", texto).strip()


def tokenizar(texto: str) -> list[str]:
    tokens = []
    for tok in normalizar(texto).split():
        if len(tok) < 3 or tok in STOPWORDS:
            continue
        tokens.append(tok)
        if len(tok) > 4 and tok.endswith("es"):
            tokens.append(tok[:-2])
        elif len(tok) > 3 and tok.endswith("s"):
            tokens.append(tok[:-1])
        for sin in SINONIMOS.get(tok, []):
            tokens.append(sin)
    return list(dict.fromkeys(tokens))


def busqueda_secuencial(conn: sqlite3.Connection, consulta: str, limite: int = 4) -> tuple[list[dict], float]:
    """Recorre secuencialmente la tabla productos y devuelve los más relevantes."""
    t0 = time.perf_counter()
    tokens = tokenizar(consulta)
    if not tokens:
        return [], (time.perf_counter() - t0) * 1000

    cur = conn.execute(
        "SELECT sku, nombre, categoria, precio, stock, ubicacion, tags, descripcion FROM productos"
    )
    resultados = []

    for row in cur:
        sku, nombre, categoria, precio, stock, ubicacion, tags, descripcion = row
        n_nombre = normalizar(nombre)
        n_tags = normalizar(tags)
        n_cat = normalizar(categoria)
        n_desc = normalizar(descripcion)

        puntaje = 0
        palabras_nombre = set(n_nombre.split())
        palabras_tags = set(n_tags.split())

        for tok in tokens:
            if tok in palabras_nombre:
                puntaje += 6
            elif tok in n_nombre:
                puntaje += 3

            if tok in palabras_tags:
                puntaje += 5
            elif tok in n_tags:
                puntaje += 2

            if tok in n_cat:
                puntaje += 2
            if tok in n_desc:
                puntaje += 1

        if puntaje > 0:
            resultados.append(
                {
                    "sku": sku,
                    "nombre": nombre,
                    "categoria": categoria,
                    "precio": precio,
                    "stock": stock,
                    "ubicacion": ubicacion,
                    "descripcion": descripcion,
                    "puntaje": puntaje,
                }
            )

    if not resultados:
        return [], (time.perf_counter() - t0) * 1000

    resultados.sort(key=lambda r: (-r["puntaje"], r["stock"] == 0, r["sku"]))
    max_puntaje = resultados[0]["puntaje"]
    filtrados = [r for r in resultados if r["puntaje"] >= max_puntaje * 0.5]
    ms = (time.perf_counter() - t0) * 1000
    return filtrados[:limite], ms


def seleccionar_skus_con_ia(model: str, consulta: str, disponibles: list[dict]) -> tuple[list[dict], str, float]:
    """
    Le pide al modelo local SOLO los códigos que sirven para la consulta (o NINGUNO).
    Al generar muy pocos tokens (~5-15), responde mucho más rápido y no inventa precios ni nombres.
    """
    lista_corta = "\n".join(
        f"- {p['sku']}: {p['nombre']} ({p['descripcion'][:75]})"
        for p in disponibles
    )
    messages = [
        {
            "role": "system",
            "content": (
                "Sos clasificador estricto de una ferretería. Solo conocés la lista BD. "
                "Entendé el uso/función y tolerá errores de escritura (moladora = amoladora). "
                "Decidí primero si lo que pide el cliente realmente existe en BD "
                "(si pide una máquina como 'amoladora' o 'bomba' y solo hay discos o accesorios, NO existe). "
                "Formato OBLIGATORIO:\n"
                "- Si NO existe: respondé solo NO\n"
                "- Si SÍ existe: respondé SI: seguido de los códigos exactos (ej: SI: CON-001, CON-002)"
            ),
        },
        {
            "role": "user",
            "content": f"Consulta: {consulta}\nBD:\n{lista_corta}",
        },
    ]

    payload = {
        "model": model,
        "messages": messages,
        "stream": False,
        "keep_alive": "30m",
        "options": {
            "temperature": 0.0,
            "num_ctx": 512,
            "num_predict": 22,
            "stop": ["\n"],
        },
    }
    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        OLLAMA_URL,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.URLError as e:
        raise RuntimeError(
            f"No me pude conectar a Ollama en {OLLAMA_URL}. ¿Está corriendo `ollama serve`? ({e})"
        ) from e

    seg = time.perf_counter() - t0
    raw = body["message"]["content"].strip()
    raw_upper = raw.upper()

    if raw_upper.startswith("NO") or "NINGUNO" in raw_upper:
        return [], raw, seg

    elegidos = [p for p in disponibles if p["sku"].upper() in raw_upper]
    return elegidos, raw, seg


def formatear_respuesta_bot(elegidos: list[dict]) -> str:
    if len(elegidos) == 1:
        p = elegidos[0]
        precio = f"${p['precio']:,}".replace(",", ".")
        return f"Te sirve: {p['nombre']} — {precio} ({p['stock']} en stock, {p['ubicacion']})."

    lineas = ["Para eso tenemos:"]
    for p in elegidos:
        precio = f"${p['precio']:,}".replace(",", ".")
        lineas.append(f"  - {p['nombre']} — {precio} ({p['stock']} en stock, {p['ubicacion']})")
    return "\n".join(lineas)


def responder_consulta(
    conn: sqlite3.Connection,
    model: str,
    consulta: str,
    debug: bool = False,
) -> str:
    productos, ms_db = busqueda_secuencial(conn, consulta, limite=4)

    if not productos:
        if debug:
            print(f"[debug] BD: 0 hits ({ms_db:.2f} ms)")
        return "No tenemos disponible un producto para esa consulta."

    disponibles = [p for p in productos if p["stock"] > 0]
    if not disponibles:
        if debug:
            print(f"[debug] BD: {len(productos)} hits sin stock ({ms_db:.2f} ms)")
        nombres = ", ".join(p["nombre"] for p in productos)
        return f"Justo ahora no tenemos stock de: {nombres}."

    elegidos, raw, seg = seleccionar_skus_con_ia(model, consulta, disponibles)
    if debug:
        skus_bd = ", ".join(p["sku"] for p in disponibles)
        print(f"[debug] BD ({ms_db:.2f} ms): {skus_bd} | IA ({seg:.2f}s): {raw}")

    if not elegidos:
        return "No tenemos disponible un producto para esa consulta."

    return formatear_respuesta_bot(elegidos)


PRUEBAS_BASICAS = [
    "disco de moladora",
    "el cosito para colgar cuadros",
    "Repuesto para la pala",
    "Quiero comprar una amoladora Bosch",
    "Necesito un flotante para el tanque de agua",
]


def main() -> None:
    parser = argparse.ArgumentParser(description="Chatbot local offline para ferretería")
    parser.add_argument("-m", "--model", default=DEFAULT_MODEL, help=f"Modelo Ollama (default: {DEFAULT_MODEL})")
    parser.add_argument("-q", "--query", help="Hacer una sola consulta y salir")
    parser.add_argument("--test", action="store_true", help="Correr consultas de prueba")
    parser.add_argument("--debug", action="store_true", help="Mostrar tiempos y candidatos de BD")
    args = parser.parse_args()

    if not DB_PATH.exists():
        print(f"No existe {DB_PATH}. Corré primero: python3 init_db.py", file=sys.stderr)
        sys.exit(1)

    conn = sqlite3.connect(DB_PATH)
    try:
        if args.test:
            for q in PRUEBAS_BASICAS:
                print(f"Vos: {q}")
                print(f"Bot: {responder_consulta(conn, args.model, q, debug=args.debug)}\n")
        elif args.query:
            print(responder_consulta(conn, args.model, args.query, debug=args.debug))
        else:
            print("Ferretería Bot (escribí 'salir' para terminar)\n")
            while True:
                try:
                    consulta = input("Vos: ").strip()
                except (EOFError, KeyboardInterrupt):
                    print("\nBot: ¡Hasta luego!")
                    break
                if not consulta:
                    continue
                if consulta.lower() in {"salir", "exit", "quit"}:
                    print("Bot: ¡Hasta luego!")
                    break
                respuesta = responder_consulta(conn, args.model, consulta, debug=args.debug)
                print(f"Bot: {respuesta}\n")
    finally:
        conn.close()


if __name__ == "__main__":
    main()
