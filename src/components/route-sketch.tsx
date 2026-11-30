"use client";

import { useReducedMotion } from "framer-motion";
import { useId } from "react";
import type { Stop } from "@/lib/sample-data";
import { cn } from "@/lib/utils";

/**
 * Lightweight SVG route preview (pre-MapLibre). The train moves along the
 * exact polyline built from the stops' coordinates, so the animation reflects the route.
 */
export function RouteSketch({ stops, className, dark = false }: { stops: Stop[]; className?: string; dark?: boolean }) {
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const pad = 28;
  const W = 300;
  const lons = stops.map((s) => s.lon);
  const lats = stops.map((s) => s.lat);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const kx = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const scale = (W - pad * 2) / ((maxLon - minLon) * kx);
  const H = Math.round((maxLat - minLat) * scale + pad * 2);
  const pts = stops.map((s) => ({
    ...s,
    x: pad + (s.lon - minLon) * kx * scale,
    y: pad + (maxLat - s.lat) * scale,
  }));
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  const line = dark ? "#D8E2D4" : "#365A47";
  const text = dark ? "#F7F6F1" : "#26352D";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("h-full w-full", className)} role="img" aria-label={stops.map((s) => s.city).join(" → ")}>
      <path d={d} fill="none" stroke={line} strokeOpacity={0.25} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <path id={`route-${id}`} d={d} fill="none" stroke={line} strokeWidth={2.5} strokeDasharray="6 7" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <g key={p.id}>
          <circle cx={p.x} cy={p.y} r={i === 0 ? 7 : 6} fill={dark ? "#243D32" : "#fff"} stroke={i === 0 ? "#D9B98C" : line} strokeWidth={2.5} />
          <text
            x={p.x + (p.x > W * 0.6 ? -10 : 10)}
            y={p.y + 4}
            textAnchor={p.x > W * 0.6 ? "end" : "start"}
            fontSize={14}
            fontWeight={600}
            fill={text}
          >
            {p.city}
          </text>
        </g>
      ))}
      <g>
        <circle r={11} fill="#D9B98C" stroke={dark ? "#243D32" : "#fff"} strokeWidth={2} />
        <path d="M-4 -3h8v5h-8z M-2.5 3.5l-1 1.5 M2.5 3.5l1 1.5" stroke="#243D32" strokeWidth={1.3} fill="none" strokeLinecap="round" />
        {reduce ? (
          <animateMotion dur="1ms" fill="freeze" keyPoints="0;0" keyTimes="0;1" calcMode="linear">
            <mpath href={`#route-${id}`} />
          </animateMotion>
        ) : (
          <animateMotion dur="14s" repeatCount="indefinite" calcMode="linear" keyPoints="0;1" keyTimes="0;1">
            <mpath href={`#route-${id}`} />
          </animateMotion>
        )}
      </g>
    </svg>
  );
}
