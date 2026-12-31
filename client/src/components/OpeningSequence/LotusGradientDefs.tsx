export interface LotusGradientDefsProps {
  idPrefix: string;
}

/**
 * Original 5-petal Lotus Tubes pink/magenta gradient definitions.
 */
export function LotusGradientDefs({ idPrefix }: LotusGradientDefsProps) {
  return (
    <defs>
      <linearGradient id={`${idPrefix}-grad-p1-body`} x1="15%" y1="12%" x2="90%" y2="96%">
        <stop offset="0%" stopColor="#a80346" />
        <stop offset="32%" stopColor="#c91865" />
        <stop offset="68%" stopColor="#eb4d91" />
        <stop offset="100%" stopColor="#d33c7b" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-grad-p1-facet`} x1="0%" y1="45%" x2="100%" y2="45%">
        <stop offset="0%" stopColor="#e21673" />
        <stop offset="45%" stopColor="#ef237e" />
        <stop offset="100%" stopColor="#f83b92" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-grad-p2-body`} x1="10%" y1="5%" x2="92%" y2="98%">
        <stop offset="0%" stopColor="#c40452" />
        <stop offset="42%" stopColor="#e11f72" />
        <stop offset="78%" stopColor="#f465a3" />
        <stop offset="100%" stopColor="#fd9bc5" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-grad-p2-facet`} x1="0%" y1="0%" x2="100%" y2="95%">
        <stop offset="0%" stopColor="#ee1b7b" />
        <stop offset="55%" stopColor="#f52f88" />
        <stop offset="100%" stopColor="#fb4e9b" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-grad-p3-left`} x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor="#b8044c" />
        <stop offset="28%" stopColor="#cc0a58" />
        <stop offset="58%" stopColor="#e22b77" />
        <stop offset="82%" stopColor="#f470a8" />
        <stop offset="100%" stopColor="#fcaacd" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-grad-p3-right`} x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor="#ea1878" />
        <stop offset="30%" stopColor="#f22b84" />
        <stop offset="60%" stopColor="#f6559c" />
        <stop offset="84%" stopColor="#fb8ec0" />
        <stop offset="100%" stopColor="#fbb9d8" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-grad-p4-body`} x1="90%" y1="5%" x2="8%" y2="98%">
        <stop offset="0%" stopColor="#c40452" />
        <stop offset="42%" stopColor="#e11f72" />
        <stop offset="78%" stopColor="#f465a3" />
        <stop offset="100%" stopColor="#fd9bc5" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-grad-p4-facet`} x1="100%" y1="0%" x2="0%" y2="95%">
        <stop offset="0%" stopColor="#ee1b7b" />
        <stop offset="55%" stopColor="#f52f88" />
        <stop offset="100%" stopColor="#fb4e9b" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-grad-p5-body`} x1="85%" y1="12%" x2="10%" y2="96%">
        <stop offset="0%" stopColor="#a80346" />
        <stop offset="32%" stopColor="#c91865" />
        <stop offset="68%" stopColor="#eb4d91" />
        <stop offset="100%" stopColor="#d33c7b" />
      </linearGradient>
      <linearGradient id={`${idPrefix}-grad-p5-facet`} x1="100%" y1="45%" x2="0%" y2="45%">
        <stop offset="0%" stopColor="#e21673" />
        <stop offset="45%" stopColor="#ef237e" />
        <stop offset="100%" stopColor="#f83b92" />
      </linearGradient>
    </defs>
  );
}
