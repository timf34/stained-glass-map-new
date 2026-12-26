import { useEffect, useRef, useState } from 'react';
import { distance, type Tour, type Leg, type Stop } from '../data/tours';

function directions(legs: Leg[]) {
  const points = [legs[0].line[0], ...legs.map(leg => leg.line[leg.line.length - 1])]
    .map(([lng, lat]) => [lat, lng].join(','));
  const params = new URLSearchParams({
    api: '1', travelmode: 'walking', origin: points[0],
    destination: points[points.length - 1], waypoints: points.slice(1, -1).join('|')
  });
  return 'https://www.google.com/maps/dir/?' + params;
}

// Show the actual walking line even before tiles load or when WebGL is unavailable.
function RouteOutline({ legs, stops }: { legs: Leg[]; stops: Stop[] }) {
  const line = legs.flatMap(leg => leg.line);
  const x = line.map(p => p[0]), y = line.map(p => p[1]);
  const left = Math.min(...x), top = Math.max(...y);
  const aspect = Math.cos(top * Math.PI / 180);
  const width = (Math.max(...x) - left) * aspect;
  const height = top - Math.min(...y);
  const scale = 270 / Math.max(width, height);
  const project = ([lng, lat]: number[]) => [
    180 + ((lng - left) * aspect - width / 2) * scale,
    160 + (top - lat - height / 2) * scale
  ].map(Math.round);
  return <svg viewBox="0 0 360 320" width="100%" height="100%" aria-label="Walking route and numbered stops">
    <polyline fill="none" stroke="#812c40" strokeWidth="4" strokeLinejoin="round"
      points={line.map(point => project(point).join(',')).join(' ')}/>
    {stops.map((stop, i) => {
      const [cx, cy] = project(i === 0 ? line[0] : legs[i-1].line.slice(-1)[0]);
      return <a key={stop.name} href={'#stop-' + (i+1)} aria-label={stop.name}>
        <circle cx={cx} cy={cy} r="15" fill="#812c40" stroke="white" strokeWidth="2"/>
        <text x={cx} y={cy+5} fill="white" textAnchor="middle">{i+1}</text>
      </a>;
    })}
  </svg>;
}

function RouteMap({ token, legs, stops }: { token?: string; legs: Leg[]; stops: Stop[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    let map: import('mapbox-gl').Map | undefined;
    let observer: ResizeObserver | undefined;
    async function init() {
      const {default: mb} = await import('mapbox-gl');
      if (cancelled || !container.current || !mb.supported()) return;
      const line = legs.flatMap(leg => leg.line);
      const bounds = new mb.LngLatBounds();
      line.forEach(([lng, lat]) => bounds.extend([lng, lat]));
      const instance = new mb.Map({
        container: container.current, style: 'mapbox://styles/mapbox/streets-v12',
        accessToken: token, bounds, fitBoundsOptions: { padding: 46 }, cooperativeGestures: true
      });
      map = instance;
      instance.addControl(new mb.NavigationControl({ showCompass: false }), 'top-right');
      observer = new ResizeObserver(() => instance.resize());
      observer.observe(container.current);
      instance.on('load', () => {
        if (cancelled) return;
        instance.addSource('walk', { type: 'geojson', data: {
          type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line }
        }});
        for (const [id, width, colour] of [['edge', 9, '#fff'], ['path', 5, '#8e3142']] as const) {
          instance.addLayer({id, source:'walk', type:'line',
            layout:{'line-join':'round','line-cap':'round'},
            paint:{'line-color':colour,'line-width':width}});
        }
        stops.forEach((s, i) => {
          const [lng, lat] = i === 0 ? line[0] : legs[i-1].line.slice(-1)[0];
          const pin = document.createElement('a');
          pin.className = 'stop-number';
          pin.href = '#stop-' + (i + 1);
          pin.title = s.name;
          pin.setAttribute('aria-label', 'Stop ' + (i + 1) + ', ' + s.name);
          pin.textContent = String(i + 1);
          new mb.Marker({element:pin}).setLngLat([lng,lat]).addTo(instance);
        });
        setReady(true);
      });
    }
    init().catch(() => setReady(false));
    return () => { cancelled = true; observer?.disconnect(); map?.remove(); };
  }, [legs, token]);

  return <div className="walk-map">
    {!ready && <RouteOutline legs={legs} stops={stops}/>}
    <div ref={container} className="map-canvas" style={{visibility:ready?'visible':'hidden'}}/>
  </div>;
}

export default function TourWalk({tour, token}: {tour: Tour; token?: string}) {
  const [viaHotel, setViaHotel] = useState(false);
  const extra = viaHotel && tour.detour;
  const stops = [...tour.stops];
  if (extra) stops.splice(extra.index, 0, extra.stop);
  const legs = extra ? extra.legs : tour.legs;
  return <div className="walk-detail">
    <aside>
      <strong aria-live="polite">{stops.length} stops · {distance(legs)} · {tour.duration}</strong>
      <RouteMap key={String(viaHotel)} legs={legs} stops={stops} token={token}/>
      {tour.detour && <label className="optional"><input type="checkbox" checked={viaHotel}
        onChange={event => setViaHotel(event.target.checked)}/> Include {tour.detour.stop.name} (ask first)</label>}
      <a className="directions" href={directions(legs)} target="_blank" rel="noopener noreferrer">Start walking in Google Maps ↗</a>
      <p>{tour.tip}</p>
      <small>Walking route via OSRM · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></small>
    </aside>
    <section aria-label="Walk stops">
      {stops.map(({name,address,text,photo,access,visit,location,artist},i) =>
        <article key={name} id={'stop-'+(i+1)}>
          <strong>{i ? legs[i-1].metres + ' m from the last stop' : 'Start here'}</strong>
          <h2><span className="stop-number">{i+1}</span>{name}</h2>
          <p>{address} · <a href={visit}>{access} ↗</a></p>
          {photo && <figure>
            <a href={photo.url}><img src={photo.url} alt={photo.alt} loading={i?'lazy':'eager'}/></a>
            {photo.credit && <figcaption>Photo by <a href={photo.credit.source}>{photo.credit.author}</a> · {photo.edit ?? 'resized'} · <a href={'https://creativecommons.org/licenses/by-sa/'+photo.credit.licence+'/'}>CC BY-SA {photo.credit.licence}</a></figcaption>}
          </figure>}
          <p>{text}</p>
          <div className="related">
            {photo?.interiorUrl && <a href={photo.interiorUrl}>See the windows from inside ↗</a>}
            {location && <a href={'/?location='+location}>View on the map →</a>}
            {artist && <a href={'/artists/'+artist[0]}>{artist[1]} →</a>}
          </div>
        </article>)}
    </section>
  </div>;
}
