import React, { useState, useMemo } from 'react';

// Modern, accessible color palette matching the UI aesthetics
const DEFAULT_PALETTE = [
  '#7c3aed', // Violet
  '#2563eb', // Blue
  '#059669', // Emerald
  '#d97706', // Amber
  '#db2777', // Pink / Rose
  '#0891b2', // Cyan
  '#4f46e5', // Indigo
  '#ea580c'  // Orange
];

export const PieChart = ({
  data = [],
  title,
  subtitle,
  size = 200,
  donut = true,
  innerRadiusRatio = 0.62,
  showLegend = true,
  centerTitle = 'Total',
  centerValue,
  valueSuffix = '',
  formatValue = (v) => v.toLocaleString()
}) => {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  // Compute totals and angle coordinates
  const { total, slices } = useMemo(() => {
    const validData = (data || []).filter((d) => (d.value || 0) > 0);
    const sum = validData.reduce((acc, curr) => acc + curr.value, 0);

    let currentAngle = 0;
    const computed = validData.map((item, index) => {
      const val = item.value;
      const pct = sum > 0 ? (val / sum) * 100 : 0;
      const angle = sum > 0 ? (val / sum) * 360 : 0;

      const startAngle = currentAngle;
      const endAngle = currentAngle + angle;
      currentAngle += angle;

      const midAngle = startAngle + angle / 2;
      const rad = ((midAngle - 90) * Math.PI) / 180;

      return {
        ...item,
        index,
        percentage: pct,
        startAngle,
        endAngle,
        angle,
        rad,
        color: item.color || DEFAULT_PALETTE[index % DEFAULT_PALETTE.length]
      };
    });

    return { total: sum, slices: computed };
  }, [data]);

  const radius = size / 2;
  const innerRadius = donut ? radius * innerRadiusRatio : 0;
  const cx = radius;
  const cy = radius;

  // Generates SVG path string for a circular slice
  const getSlicePath = (slice) => {
    // If single slice occupies 100% (360 degrees)
    if (slice.angle >= 359.99) {
      if (innerRadius <= 0) {
        return `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy + radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy - radius} Z`;
      }
      return `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy + radius} A ${radius} ${radius} 0 1 1 ${cx} ${cy - radius} M ${cx} ${cy - innerRadius} A ${innerRadius} ${innerRadius} 0 1 0 ${cx} ${cy + innerRadius} A ${innerRadius} ${innerRadius} 0 1 0 ${cx} ${cy - innerRadius} Z`;
    }

    const startRad = ((slice.startAngle - 90) * Math.PI) / 180;
    const endRad = ((slice.endAngle - 90) * Math.PI) / 180;

    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);

    const largeArc = slice.angle > 180 ? 1 : 0;

    if (innerRadius <= 0) {
      return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    }

    const ix1 = cx + innerRadius * Math.cos(endRad);
    const iy1 = cy + innerRadius * Math.sin(endRad);
    const ix2 = cx + innerRadius * Math.cos(startRad);
    const iy2 = cy + innerRadius * Math.sin(startRad);

    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix2} ${iy2} Z`;
  };

  const activeSlice = hoveredIndex !== null ? slices[hoveredIndex] : null;

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-white/85 border border-violet-500/15 shadow-xs flex flex-col justify-between transition-all hover:border-violet-500/25">
      {/* Header */}
      {(title || subtitle) && (
        <div className="pb-3 mb-3 border-b border-violet-500/10">
          {title && <h3 className="text-xs sm:text-sm font-bold text-[#181622]">{title}</h3>}
          {subtitle && <p className="text-[11px] text-[#706b82] mt-0.5">{subtitle}</p>}
        </div>
      )}

      {/* Main Chart Body: SVG Pie + Legend */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-auto">
        {/* SVG Container */}
        <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="overflow-visible select-none drop-shadow-2xs"
          >
            {slices.length === 0 ? (
              <circle
                cx={cx}
                cy={cy}
                r={radius - 4}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={donut ? (radius - innerRadius) : radius}
              />
            ) : (
              slices.map((slice, i) => {
                const isHovered = hoveredIndex === i;
                const offset = isHovered ? 4 : 0;
                const ox = Math.cos(slice.rad) * offset;
                const oy = Math.sin(slice.rad) * offset;

                return (
                  <g
                    key={i}
                    transform={`translate(${ox}, ${oy})`}
                    style={{ transition: 'transform 200ms ease, opacity 200ms ease' }}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  >
                    <path
                      d={getSlicePath(slice)}
                      fill={slice.color}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                      opacity={hoveredIndex === null || isHovered ? 1 : 0.65}
                      className="transition-opacity duration-200"
                    />
                  </g>
                );
              })
            )}
          </svg>

          {/* Donut Center Display */}
          {donut && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-3"
              style={{
                width: innerRadius * 2,
                height: innerRadius * 2,
                margin: 'auto'
              }}
            >
              {activeSlice ? (
                <>
                  <span className="text-[10px] text-[#78738b] font-medium truncate max-w-[100px]" title={activeSlice.label}>
                    {activeSlice.label}
                  </span>
                  <span className="text-base font-bold font-mono text-[#181622] leading-tight mt-0.5">
                    {formatValue(activeSlice.value)}{valueSuffix}
                  </span>
                  <span className="text-[11px] font-semibold text-violet-700 mt-0.5">
                    {activeSlice.percentage.toFixed(1)}%
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[10px] text-[#78738b] font-medium uppercase tracking-wider">
                    {centerTitle}
                  </span>
                  <span className="text-base font-bold font-mono text-[#181622] leading-tight mt-0.5">
                    {centerValue !== undefined ? centerValue : formatValue(total)}{valueSuffix}
                  </span>
                  <span className="text-[10px] text-[#8e899e] mt-0.5">
                    {slices.length} segments
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Legend */}
        {showLegend && (
          <div className="flex-1 w-full sm:w-auto space-y-1.5 min-w-[160px]">
            {slices.map((slice, i) => {
              const isHovered = hoveredIndex === i;
              return (
                <div
                  key={i}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className={`flex items-center justify-between gap-2.5 px-2.5 py-1 rounded-xl text-xs transition-all cursor-pointer ${
                    isHovered
                      ? 'bg-violet-500/10 font-semibold'
                      : 'hover:bg-violet-500/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate text-[#2a2738]" title={slice.label}>
                      {slice.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                    <span className="text-[#656077]">{formatValue(slice.value)}</span>
                    <span className="text-[#8e899e] w-10 text-right font-sans font-medium text-[10px]">
                      {slice.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

