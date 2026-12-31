import { INDUSTRIES_DATA } from './industries.data';

interface IndustryNavigationProps {
  activeIndex: number;
  onSelectIndustry: (index: number) => void;
}

export function IndustryNavigation({
  activeIndex,
  onSelectIndustry,
}: IndustryNavigationProps) {
  const activeIndustry = INDUSTRIES_DATA[activeIndex] ?? INDUSTRIES_DATA[0];

  return (
    <div
      className="ind-nav-wrap"
      style={{ '--ind-accent': activeIndustry.accentColor } as React.CSSProperties}
    >
      <div className="ind-nav-right">
        <span className="ind-nav-counter" aria-live="polite">
          {activeIndustry.number}
        </span>

        <nav className="ind-nav-rail" aria-label="Industries navigation">
          {INDUSTRIES_DATA.map((item, idx) => {
            const isCurrent = idx === activeIndex;
            const fullName = `${item.lines[0]} ${item.lines[1]}`;
            return (
              <button
                key={item.id}
                type="button"
                className="ind-nav-item"
                aria-label={`Jump to ${fullName}`}
                aria-current={isCurrent ? 'true' : undefined}
                onClick={() => onSelectIndustry(idx)}
              >
                <span className="ind-nav-tooltip">{item.shortName}</span>
                <span className="ind-nav-bar">
                  <span
                    className="ind-nav-bar-fill"
                    style={{
                      backgroundColor: isCurrent ? item.accentColor : undefined,
                    }}
                  />
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
