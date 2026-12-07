import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Minus, Plus } from "lucide-react";
import type { LonLat } from "@/lib/road-route";

const TILE_SIZE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 17;
const TILE_URL = "https://tile.openstreetmap.org";

function clampZoom(zoom: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(zoom)));
}

function worldPoint(point: LonLat, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const x = ((point.lng + 180) / 360) * scale;
  const sin = Math.sin((point.lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function geoPoint(x: number, y: number, zoom: number): LonLat {
  const scale = TILE_SIZE * 2 ** zoom;
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat, lng };
}

function fitFrame(bounds: [LonLat, LonLat], width: number, height: number) {
  const [first, second] = bounds;
  const minLat = Math.min(first.lat, second.lat);
  const maxLat = Math.max(first.lat, second.lat);
  const minLng = Math.min(first.lng, second.lng);
  const maxLng = Math.max(first.lng, second.lng);
  const padLat = Math.max((maxLat - minLat) * 0.12, 0.0015);
  const padLng = Math.max((maxLng - minLng) * 0.12, 0.0015);
  const center = { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 };

  let zoom = MAX_ZOOM;
  while (zoom > MIN_ZOOM) {
    const west = worldPoint({ lat: center.lat, lng: minLng - padLng }, zoom);
    const east = worldPoint({ lat: center.lat, lng: maxLng + padLng }, zoom);
    const north = worldPoint({ lat: maxLat + padLat, lng: center.lng }, zoom);
    const south = worldPoint({ lat: minLat - padLat, lng: center.lng }, zoom);
    if (east.x - west.x <= width * 0.9 && south.y - north.y <= height * 0.84) break;
    zoom -= 1;
  }
  return { center, zoom };
}

type Frame = { center: LonLat; zoom: number };

export function TileMap({
  center,
  zoom = 13,
  bounds,
  className = "",
  ariaLabel,
  children,
}: {
  center?: LonLat;
  zoom?: number;
  bounds?: [LonLat, LonLat];
  className?: string;
  ariaLabel: string;
  children?: (project: (point: LonLat) => { x: number; y: number }) => ReactNode;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(
    null,
  );
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [override, setOverride] = useState<Frame | null>(null);
  const [failedTiles, setFailedTiles] = useState<Set<string>>(new Set());

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const boundsKey = bounds
    ? `${bounds[0].lat},${bounds[0].lng},${bounds[1].lat},${bounds[1].lng}`
    : "";
  const centerKey = center ? `${center.lat},${center.lng}` : "";

  const requested = useMemo<Frame | null>(() => {
    if (bounds && size.width > 0 && size.height > 0) {
      return fitFrame(bounds, size.width, size.height);
    }
    if (center) return { center, zoom: clampZoom(zoom) };
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey, centerKey, zoom, size.width, size.height]);

  useEffect(() => {
    setOverride(null);
    setPan({ x: 0, y: 0 });
  }, [boundsKey, centerKey, zoom, size.width, size.height]);

  const frame = override ?? requested;

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (elementRef.current?.hasPointerCapture(event.pointerId)) {
      elementRef.current.releasePointerCapture(event.pointerId);
    }
    if (!drag || !frame) {
      setPan({ x: 0, y: 0 });
      return;
    }
    const panX = drag.panX + event.clientX - drag.startX;
    const panY = drag.panY + event.clientY - drag.startY;
    if (Math.abs(panX - drag.panX) < 2 && Math.abs(panY - drag.panY) < 2) {
      setPan({ x: 0, y: 0 });
      return;
    }
    const current = worldPoint(frame.center, frame.zoom);
    setOverride({
      center: geoPoint(current.x - panX, current.y - panY, frame.zoom),
      zoom: frame.zoom,
    });
    setPan({ x: 0, y: 0 });
  }

  const layout = frame ? worldPoint(frame.center, frame.zoom) : null;
  const left = layout ? layout.x - size.width / 2 - pan.x : 0;
  const top = layout ? layout.y - size.height / 2 - pan.y : 0;

  const tiles: { key: string; src: string; x: number; y: number }[] = [];
  if (frame && layout && size.width > 0 && size.height > 0) {
    const count = 2 ** frame.zoom;
    const minX = Math.floor(left / TILE_SIZE);
    const maxX = Math.floor((left + size.width) / TILE_SIZE);
    const minY = Math.floor(top / TILE_SIZE);
    const maxY = Math.floor((top + size.height) / TILE_SIZE);
    for (let tileX = minX; tileX <= maxX; tileX += 1) {
      for (let tileY = minY; tileY <= maxY; tileY += 1) {
        if (tileY < 0 || tileY >= count) continue;
        const wrappedX = ((tileX % count) + count) % count;
        tiles.push({
          key: `${frame.zoom}/${tileX}/${tileY}`,
          src: `${TILE_URL}/${frame.zoom}/${wrappedX}/${tileY}.png`,
          x: tileX * TILE_SIZE - left,
          y: tileY * TILE_SIZE - top,
        });
      }
    }
  }

  const project = (point: LonLat) => {
    if (!frame) return { x: 0, y: 0 };
    const world = worldPoint(point, frame.zoom);
    return { x: world.x - left, y: world.y - top };
  };

  // Keep the map usable when tile hosts are blocked or the browser is offline:
  // the schematic grid, route and pins still render over the same projection.
  const tilesOffline = tiles.length > 0 && tiles.every((tile) => failedTiles.has(tile.src));

  return (
    <div
      ref={elementRef}
      className={`tile-map ${className}`}
      role="region"
      aria-label={ariaLabel}
      onPointerDown={(event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        if ((event.target as HTMLElement).closest("button, a")) return;
        dragRef.current = {
          startX: event.clientX,
          startY: event.clientY,
          panX: pan.x,
          panY: pan.y,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const drag = dragRef.current;
        if (!drag) return;
        setPan({
          x: drag.panX + event.clientX - drag.startX,
          y: drag.panY + event.clientY - drag.startY,
        });
      }}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div className="tile-map-grid" aria-hidden="true" />
      {tilesOffline && <span className="tile-map-offline">Schematic map · tiles offline</span>}
      {tiles.map((tile) => (
        <img
          key={tile.key}
          src={tile.src}
          srcSet={`${tile.src} 1x`}
          sizes={`${TILE_SIZE}px`}
          width={TILE_SIZE}
          height={TILE_SIZE}
          alt=""
          draggable={false}
          loading="eager"
          decoding="async"
          style={{ left: tile.x, top: tile.y }}
          onError={() =>
            setFailedTiles((current) => {
              if (current.has(tile.src)) return current;
              const next = new Set(current);
              next.add(tile.src);
              return next;
            })
          }
          onLoad={() =>
            setFailedTiles((current) => {
              if (!current.has(tile.src)) return current;
              const next = new Set(current);
              next.delete(tile.src);
              return next;
            })
          }
        />
      ))}

      {frame && <div className="tile-map-overlay">{children ? children(project) : null}</div>}

      {frame && (
        <div className="tile-map-zoom">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => {
              setOverride({ center: frame.center, zoom: clampZoom(frame.zoom + 1) });
              setPan({ x: 0, y: 0 });
            }}
            disabled={frame.zoom >= MAX_ZOOM}
          >
            <Plus />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => {
              setOverride({ center: frame.center, zoom: clampZoom(frame.zoom - 1) });
              setPan({ x: 0, y: 0 });
            }}
            disabled={frame.zoom <= MIN_ZOOM}
          >
            <Minus />
          </button>
        </div>
      )}

      <span className="tile-map-attribution">
        ©{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap
        </a>
      </span>
    </div>
  );
}
