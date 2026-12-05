import s from './BrandMark.module.css';

/**
 * Marca geométrica provisional. D-09 (nombre y logo) sigue pendiente:
 * no inventamos un imagotipo definitivo, solo una referencia de taller.
 */
export function BrandMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={s.mark} data-size={size} aria-hidden="true">
      <span className={s.ring} />
      <span className={s.crossH} />
      <span className={s.crossV} />
      <span className={s.dot} />
      <span className={s.tickTop} />
      <span className={s.tickBottom} />
    </span>
  );
}
