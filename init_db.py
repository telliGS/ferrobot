#!/usr/bin/env python3
"""Crea y carga la base de datos SQLite de prueba para la ferretería."""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent / "ferreteria.db"

PRODUCTOS = [
    # Palas y repuestos
    ("PAL-001", "Cabo de madera para pala ancha 1.20m", "Herramientas manuales", 6500, 14, "Pasillo 1 - Estante A",
     "repuesto pala palo mango madera ancha", "Repuesto de mango de madera 1.20m para reemplazar el cabo roto de una pala ancha."),
    ("PAL-002", "Cabo de madera para pala de punta con empuñadura D", "Herramientas manuales", 7900, 9, "Pasillo 1 - Estante A",
     "repuesto pala palo mango empuñadura punta", "Repuesto de cabo corto con manija tipo D para pala de punta o pocera."),
    ("PAL-003", "Remache de hierro para cabo de pala (bolsa x10)", "Fijaciones", 1800, 25, "Pasillo 1 - Estante B",
     "repuesto pala remache clavo fijar cabo mango", "Repuesto para sujetar y fijar el cabo de madera a palas y azadas."),
    ("PAL-004", "Pala ancha forjada Gherardi con cabo", "Herramientas manuales", 34500, 6, "Pasillo 1 - Estante A",
     "pala ancha obra construccion arena cemento", "Pala ancha de acero forjado templado con cabo de madera colocado."),
    ("PAL-005", "Pala de punta corazón forjada", "Herramientas manuales", 32900, 4, "Pasillo 1 - Estante A",
     "pala punta pozo tierra jardin obra", "Pala de punta reforzada para excavación y jardinería."),
    ("PAL-006", "Cabo de madera para martillo galponero 33cm", "Herramientas manuales", 3200, 12, "Pasillo 1 - Estante A",
     "repuesto martillo mango palo madera", "Repuesto de cabo de madera dura para martillo galponero o de uña."),
    ("PAL-007", "Cabo de madera para maza 90cm", "Herramientas manuales", 5800, 7, "Pasillo 1 - Estante A",
     "repuesto maza pico mango palo madera", "Cabo reforzado de 90cm para maza de obra o pico."),

    # Tornillería y fijaciones
    ("TOR-001", "Tornillo autoperforante T2 aguja 6x1 (caja x100)", "Tornillería", 4200, 30, "Pasillo 2 - Cajón 1",
     "tornillo durlock chapa madera autoperforante t2", "Tornillos negros punta aguja ideales para perfiles de durlock y madera."),
    ("TOR-002", "Tarugo Fischer N°8 con tope (bolsa x50)", "Fijaciones", 3900, 22, "Pasillo 2 - Cajón 4",
     "tarugo taco pared ladrillo colgar cuadro estante 8mm", "Sirve para colgar cuadros, estantes o fijar tornillos en pared de ladrillo macizo u hormigón."),
    ("TOR-003", "Tarugo N°6 para ladrillo hueco con tornillo (x20)", "Fijaciones", 2900, 18, "Pasillo 2 - Cajón 4",
     "tarugo taco pared ladrillo hueco colgar cuadro estante 6mm", "Sirve para colgar cuadros, repisas o estantes en pared de ladrillo hueco; trae tornillos."),
    ("TOR-004", "Clavo punta París 2 pulgadas (por kg)", "Fijaciones", 5100, 15, "Pasillo 2 - Cajón 8",
     "clavo madera carpinteria obra hierro", "Clavos de acero pulido punta París de 2 pulgadas, venta al peso."),
    ("TOR-005", "Bulón hexagonal 3/8 x 2 pulgadas con tuerca", "Tornillería", 450, 120, "Pasillo 2 - Cajón 12",
     "bulon tornillo tuerca hierro estructura metal", "Bulón galvanizado rosca Whitworth con tuerca hexagonal."),

    # Plomería / Agua
    ("PLO-001", "Cuerito de goma 1/2 para canilla (blister x5)", "Plomería", 1500, 40, "Pasillo 3 - Estante A",
     "canilla gotera pierde agua repuesto goma valvula", "Cueritos de goma de 1/2 pulgada para reparar canillas comunes que gotean."),
    ("PLO-002", "Cabezal cerámico 1/2 cuarto de vuelta", "Plomería", 8900, 11, "Pasillo 3 - Estante A",
     "canilla griferia repuesto gotera pierde agua cierre ceramico", "Repuesto de vástago cerámico universal de 1/2 para grifería de baño o cocina."),
    ("PLO-003", "Cinta de teflón alta densidad 1/2 x 10m", "Plomería", 1600, 50, "Pasillo 3 - Estante A",
     "teflon sellar rosca caño agua perdida gotera", "Cinta de PTFE alta densidad para sellar uniones roscadas de agua."),
    ("PLO-004", "Sellador de roscas Hidro 3 pomo 50cc", "Plomería", 4800, 16, "Pasillo 3 - Estante B",
     "sellador caño rosca perdida agua gas", "Sellador anaeróbico/fraguado para roscas de cañerías de agua."),
    ("PLO-005", "Llave de paso esférica PVC 1/2 pulgada", "Plomería", 5400, 13, "Pasillo 3 - Estante B",
     "llave paso cortar agua caño pvc", "Válvula esférica roscada de PVC para corte rápido de agua."),
    ("PLO-006", "Flexible mallado acero inoxidable 1/2 x 40cm", "Plomería", 6200, 19, "Pasillo 3 - Estante C",
     "flexible manguera bacha inodoro bidet agua", "Chicotillo flexible mallado para conexión de inodoro, bidet o grifería."),
    ("PLO-007", "Flotante con boya 1/2 para tanque de agua", "Plomería", 9500, 0, "Pasillo 3 - Estante D",
     "flotante tanque agua boya valvula repuesto", "Válvula flotante de bronce con boya plástica para tanque elevado."),

    # Electricidad
    ("ELE-001", "Cinta aisladora negra 20m Tacsa", "Electricidad", 2400, 45, "Pasillo 4 - Estante A",
     "cinta aisladora cable electricidad empalme", "Cinta aisladora de PVC ignífuga, rollo de 20 metros."),
    ("ELE-002", "Tomacorriente doble 10A módulo Jeluz", "Electricidad", 4100, 28, "Pasillo 4 - Estante B",
     "enchufe toma corriente pared electricidad", "Módulo tomacorriente doble de 10A línea Verona."),
    ("ELE-003", "Llave térmica bipolar 20A Sica", "Electricidad", 11800, 10, "Pasillo 4 - Estante C",
     "termica disyuntor tablero luz electricidad corte", "Interruptor termomagnético bipolar curva C de 20 Amperes."),
    ("ELE-004", "Cable unipolar 2.5mm celeste (por metro)", "Electricidad", 1150, 180, "Pasillo 4 - Bobinas",
     "cable electricidad instalacion cobre", "Cable normalizado IRAM 2.5mm de cobre flexible."),
    ("ELE-005", "Portalámpara cerámico rosca E27", "Electricidad", 1900, 24, "Pasillo 4 - Estante A",
     "portalampara foco lampara luz rosca", "Portalámpara de porcelana resistente a altas temperaturas."),
    ("ELE-006", "Lámpara LED 12W rosca E27 luz fría", "Electricidad", 2800, 35, "Pasillo 4 - Estante A",
     "foco lampara led luz fria blanca", "Foco LED bajo consumo equivalente a 100W incandescentes."),

    # Pinturería y adhesivos
    ("PIN-001", "Lija al agua grano 180 (hoja)", "Pinturería", 950, 60, "Pasillo 5 - Estante A",
     "lija lijar pared auto metal suave fino", "Hoja de lija al agua grano fino 180 para terminaciones."),
    ("PIN-002", "Lija para madera grano 80 (hoja)", "Pinturería", 800, 55, "Pasillo 5 - Estante A",
     "lija lijar madera gruesa desbaste", "Hoja de lija de papel grano 80 para desbaste de madera."),
    ("PIN-003", "Pincel N°20 cerda blanca", "Pinturería", 4300, 17, "Pasillo 5 - Estante B",
     "pincel brocha pintar pared madera esmalte", "Pincel ancho N°20 apto para látex y esmalte sintético."),
    ("PIN-004", "Rodillo lana sintética 22cm con mango", "Pinturería", 7600, 11, "Pasillo 5 - Estante B",
     "rodillo pintar pared latex techo", "Rodillo antigota de 22cm para pintura al látex."),
    ("PIN-005", "Enduido plástico interior 1kg", "Pinturería", 5200, 14, "Pasillo 5 - Estante C",
     "enduido tapar agujero grieta pared masilla", "Enduido listo para usar, ideal para tapar fisuras e imperfecciones."),
    ("ADH-001", "Poxipol 10 minutos gris 21g", "Adhesivos", 6400, 20, "Mostrador - Estante 1",
     "pegamento metal hierro soldadura fria arreglar pegar", "Adhesivo epoxi bicomponente de alta resistencia para metal, vidrio, madera y cemento."),
    ("ADH-002", "La Gotita adhesivo instantáneo 2ml", "Adhesivos", 2900, 32, "Mostrador - Estante 1",
     "pegamento rapido instantaneo plastico goma porcelana", "Cianoacrilato de pegado rápido en segundos."),
    ("ADH-003", "Silicona acética transparente cartucho 280ml", "Adhesivos", 5900, 15, "Pasillo 5 - Estante C",
     "sellador silicona vidrio baño bacha ventana agua", "Sellador siliconado antihongos para vidrio, aluminio y sanitarios."),

    # Consumibles para herramientas eléctricas
    ("CON-001", "Disco de corte fino 115mm para metal Tyrolit", "Abrasivos", 1950, 50, "Pasillo 6 - Estante A",
     "amoladora disco cortar hierro metal chapa 4 1/2", "Disco abrasivo de 115x1mm para amoladora angular, corte rápido de acero."),
    ("CON-002", "Disco diamantado 115mm segmentado", "Abrasivos", 8400, 12, "Pasillo 6 - Estante A",
     "amoladora disco cortar pared ladrillo hormigon ceramica", "Disco diamantado para corte en seco de mampostería y hormigón."),
    ("CON-003", "Mecha widia 8mm para pared", "Mechas", 3100, 21, "Pasillo 6 - Estante B",
     "broca mecha taladro agujerear pared ladrillo 8mm", "Mecha con punta de carburo de tungsteno para mampostería."),
    ("CON-004", "Mecha acero rápido HSS 6mm para metal", "Mechas", 2700, 19, "Pasillo 6 - Estante B",
     "broca mecha taladro agujerear hierro metal chapa madera 6mm", "Mecha HSS rectificada para metales y plásticos."),
    ("CON-005", "Hoja de sierra bimetal 24 dientes Bahco", "Herramientas manuales", 3600, 26, "Pasillo 6 - Estante B",
     "sierrita sierra arco cortar caño hierro metal repuesto", "Hoja de sierra manual irrompible de 12 pulgadas para metales."),

    # Jardín y varios
    ("JAR-001", "Tanza para bordeadora 2.0mm x 15m", "Jardinería", 3800, 16, "Pasillo 7 - Estante A",
     "bordeadora desmalezadora pasto repuesto nylon hilo", "Carretel de tanza redonda de 2mm para bordeadora eléctrica."),
    ("JAR-002", "Acople rápido plástico para manguera 1/2", "Jardinería", 2200, 23, "Pasillo 7 - Estante A",
     "manguera riego conectar acople jardin agua", "Conector rápido para manguera de riego de 1/2 pulgada."),
    ("VAR-001", "WD-40 lubricante multiuso aerosol 240ml", "Lubricantes", 9800, 13, "Mostrador - Estante 2",
     "afloja tornillo oxido bisagra chirria lubricante aceite", "Aceite penetrante desoxidante y lubricante multiuso."),
    ("VAR-002", "Candado de bronce 40mm Sekur con 2 llaves", "Cerrajería", 11200, 9, "Mostrador - Estante 2",
     "candado seguridad reja porton llave", "Candado cuerpo de bronce macizo arco templado de 40mm."),
    ("VAR-003", "Guantes moteados de algodón (par)", "Seguridad", 1700, 40, "Pasillo 1 - Estante C",
     "guante trabajo obra pala jardin manos proteccion", "Guantes tejidos con puntos de PVC antideslizantes en palma."),
]


def init_db() -> None:
    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.execute(
        """
        CREATE TABLE productos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sku TEXT UNIQUE NOT NULL,
            nombre TEXT NOT NULL,
            categoria TEXT NOT NULL,
            precio INTEGER NOT NULL,
            stock INTEGER NOT NULL,
            ubicacion TEXT NOT NULL,
            tags TEXT NOT NULL,
            descripcion TEXT NOT NULL
        )
        """
    )
    cur.executemany(
        """
        INSERT INTO productos (sku, nombre, categoria, precio, stock, ubicacion, tags, descripcion)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        PRODUCTOS,
    )
    conn.commit()
    total = cur.execute("SELECT COUNT(*) FROM productos").fetchone()[0]
    conn.close()
    print(f"Base de datos creada en {DB_PATH} con {total} productos.")


if __name__ == "__main__":
    init_db()
