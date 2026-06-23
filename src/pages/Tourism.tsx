import { useEffect, useState } from 'react';
import { divIcon } from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { pageHeroes, tourismGalleryItems, tourismGuides, touristSpots } from '../data';
import type { TouristSpot } from '../types';

const mapCenter: [number, number] = touristSpots[0]?.coordinates ?? [8.1914, 125.9131];
const spotIcon = divIcon({
  className: '',
  html: '<span class="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-sky-700 text-white shadow-lg"><span class="h-2.5 w-2.5 rounded-full bg-white"></span></span>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
  popupAnchor: [0, -16],
});

const tourismSlides = [
  {
    title: 'Mt. Kitanglad Scenic View',
    subtitle: 'Mountain view destination',
    description: 'A highland destination with mountain scenery, cool air, and wide natural views for calm sightseeing and outdoor photos.',
    image: '/assets/mt%20ktianglad.jpg',
    tag: 'Mountain View',
    gradient: 'linear-gradient(90deg, rgba(7,17,31,0.92), rgba(7,17,31,0.58), rgba(0,107,107,0.24))',
  },
  {
    title: 'Flower Garden',
    subtitle: 'Colorful local flower stop',
    description: 'A bright flower destination for relaxed visits, family photos, and peaceful nature moments along the local tourism route.',
    image: '/assets/flower%202.jpg',
    tag: 'Flower Tourism',
    gradient: 'linear-gradient(90deg, rgba(7,17,31,0.9), rgba(0,106,166,0.5), rgba(200,155,60,0.18))',
  },
  {
    title: 'Roty Peaks',
    subtitle: 'Scenic peak viewpoint',
    description: 'A scenic peak destination with open views, outdoor photo spots, and a stronger nature-focused travel experience.',
    image: '/assets/roty.jpg',
    tag: 'Peak View',
    gradient: 'linear-gradient(90deg, rgba(7,17,31,0.92), rgba(0,107,107,0.48), rgba(7,17,31,0.24))',
  },
];

export default function Tourism() {
  const [selectedSpot, setSelectedSpot] = useState<TouristSpot>(touristSpots[0]);

  return (
    <>
      <TourismHero />
      <main className="bg-[var(--brand-navy)] text-[#f8fafc]">
        <section className="mx-auto w-full max-w-[1200px] px-4 pb-16 pt-14 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8 lg:pb-24">
          <div className="max-w-4xl">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-[#4de0d0]">{pageHeroes.tourism.eyebrow}</p>
            <h1 className="mt-4 max-w-4xl font-serif text-[30px] font-bold leading-[1.05] tracking-tight text-[#f8fafc] sm:text-4xl md:text-5xl lg:text-[54px]">{pageHeroes.tourism.title}</h1>
            <p className="mt-5 max-w-[720px] text-base leading-8 text-[#a8b3c7] sm:text-lg">{pageHeroes.tourism.description}</p>
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-[1200px] gap-7 px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8 lg:pb-24 min-[900px]:grid-cols-[0.9fr_1.1fr] min-[900px]:items-stretch">
          <div className="grid content-start gap-4">
            <div className="rounded-3xl border border-white/10 bg-white/[0.055] p-5 shadow-2xl shadow-black/20 backdrop-blur">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#c89b3c]">Map Guide</p>
              <h2 className="mt-2 text-xl font-black text-[#f8fafc]">Choose a destination</h2>
              <p className="mt-2 text-sm leading-6 text-[#a8b3c7]">Tap a card to move the Leaflet map and open complete details for that tourism spot.</p>
            </div>

            {touristSpots.map((spot) => {
              const isSelected = selectedSpot.id === spot.id;

              return (
                <button key={spot.id} type="button" onClick={() => setSelectedSpot(spot)} className={`group rounded-3xl border p-4 text-left shadow-2xl shadow-black/10 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[#c89b3c]/70 hover:bg-white/[0.075] ${isSelected ? 'border-[#c89b3c]/80 bg-[#4de0d0]/[0.09] ring-2 ring-[#4de0d0]/20 shadow-[#4de0d0]/10' : 'border-white/10 bg-white/[0.045]'}`}>
                  <div className="flex items-start gap-4">
                    {spot.image_url ? <img src={spot.image_url} alt={spot.name} className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-lg shadow-black/20" /> : <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-[#4de0d0]/10 text-[#4de0d0]">
                      <svg aria-hidden="true" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z" /><path d="M12 10.5h.01" /></svg>
                    </div>}
                    <div className="min-w-0">
                      <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#4de0d0]">{spot.category}</p>
                      <h3 className="mt-1 text-lg font-black text-[#f8fafc]">{spot.name}</h3>
                      <p className="mt-2 text-sm leading-6 text-[#a8b3c7]">{spot.description}</p>
                      <p className="mt-3 text-xs font-black uppercase tracking-[0.12em] text-[#c89b3c]">{spot.location}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.055] p-4 shadow-2xl shadow-black/25 backdrop-blur sm:p-5">
            <div className="px-1 pb-4">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#4de0d0]">Interactive Location Map</p>
              <h2 className="mt-2 text-2xl font-black text-[#f8fafc] sm:text-3xl">{selectedSpot.name}</h2>
            </div>
            <div className="h-[320px] overflow-hidden rounded-[1.6rem] border border-white/10 bg-slate-900 sm:h-[360px] lg:h-[400px]">
              <MapContainer center={mapCenter} zoom={15} scrollWheelZoom={false} className="h-full w-full">
                <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapFocus coordinates={selectedSpot.coordinates} />
                {touristSpots.map((spot) => (
                  <Marker key={spot.id} position={spot.coordinates} icon={spotIcon}>
                    <Popup><strong>{spot.name}</strong><br />{spot.category}<br />{spot.location}<br /><span>{spot.description}</span></Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
            <SelectedSpotDetails spot={selectedSpot} />
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8 lg:pb-24">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tourismGuides.map((guide) => <article key={guide.title} className="flex h-full flex-col rounded-3xl border border-white/10 bg-white/[0.055] p-6 shadow-2xl shadow-black/15 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[#c89b3c]/60 hover:bg-white/[0.075]"><p className="text-xs font-black uppercase tracking-[0.2em] text-[#c89b3c]">Visitor Info</p><h3 className="mt-3 text-xl font-black text-[#f8fafc]">{guide.title}</h3><p className="mt-3 text-sm leading-7 text-[#a8b3c7]">{guide.detail}</p></article>)}
          </div>
        </section>

        <section className="mx-auto w-full max-w-[1200px] px-4 pb-20 sm:px-6 sm:pb-24 lg:px-8 lg:pb-28">
          <div className="max-w-3xl">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-[#4de0d0]">Gallery</p>
            <h2 className="mt-3 font-serif text-4xl font-bold leading-tight text-[#f8fafc] sm:text-5xl">Community Travel Moments</h2>
            <p className="mt-4 text-base leading-8 text-[#a8b3c7]">Local travel captions for nature stops, cultural gatherings, market life, and civic spaces around La Fortuna.</p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {tourismGalleryItems.map((item) => <article key={item.title} className="rounded-3xl border border-white/10 bg-white/[0.055] p-6 shadow-2xl shadow-black/15 backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[#c89b3c]/60 hover:bg-white/[0.075]"><p className="text-xs font-black uppercase tracking-[0.2em] text-[#c89b3c]">{item.category}</p><h3 className="mt-3 text-xl font-black text-[#f8fafc]">{item.title}</h3><p className="mt-3 text-sm leading-7 text-[#a8b3c7]">{item.caption}</p></article>)}
          </div>
        </section>
      </main>
    </>
  );
}

function SelectedSpotDetails({ spot }: { spot: TouristSpot }) {
  return (
    <div className="mt-5 grid gap-5 border-t border-white/10 pt-5 lg:grid-cols-[0.75fr_1.25fr]">
      {spot.image_url ? <img src={spot.image_url} alt={spot.name} className="h-52 w-full rounded-3xl object-cover shadow-2xl shadow-black/25 sm:h-60 lg:h-full" /> : null}
      <div>
        <p className="text-xs font-black uppercase tracking-[0.18em] text-[#c89b3c]">Selected Destination Details</p>
        <p className="mt-3 text-sm leading-7 text-[#a8b3c7]">{spot.full_description ?? spot.description}</p>
        <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <DetailItem label="Location" value={spot.location} />
          <DetailItem label="Best Time" value={spot.best_time ?? 'Any comfortable visiting time'} />
          <DetailItem label="Directions" value={spot.directions ?? 'Ask the barangay office for updated visitor directions.'} />
          <DetailItem label="Coordinates" value={`${spot.coordinates[0]}, ${spot.coordinates[1]}`} />
        </div>
        {spot.visitor_notes ? <p className="mt-5 rounded-2xl border border-[#4de0d0]/20 bg-[#4de0d0]/10 p-4 text-sm font-bold leading-6 text-[#dffdf9]">{spot.visitor_notes}</p> : null}
        {spot.nearby_landmarks?.length ? <div className="mt-5 flex flex-wrap gap-2">{spot.nearby_landmarks.map((landmark) => <span key={landmark} className="rounded-full border border-[#c89b3c]/25 bg-[#c89b3c]/10 px-3 py-1 text-xs font-black uppercase tracking-[0.12em] text-[#f2d28b]">{landmark}</span>)}</div> : null}
      </div>
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
      <p className="text-xs font-black uppercase tracking-[0.16em] text-[#4de0d0]">{label}</p>
      <p className="mt-2 font-bold leading-6 text-[#f8fafc]">{value}</p>
    </div>
  );
}

function TourismHero() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [stopped, setStopped] = useState(false);
  const activeSlide = tourismSlides[activeIndex];
  const visibleThumbnails = tourismSlides.map((_, offset) => {
    const index = (activeIndex + offset) % tourismSlides.length;
    return { slide: tourismSlides[index], index };
  });

  useEffect(() => {
    if (stopped) return;

    const interval = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % tourismSlides.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [stopped]);

  function goToSlide(index: number, stopAutoplay = true) {
    if (stopAutoplay) setStopped(true);
    setActiveIndex((index + tourismSlides.length) % tourismSlides.length);
  }

  return (
    <section
      className="relative isolate min-h-[calc(100vh-117px)] overflow-hidden bg-[var(--brand-navy)] text-white"
      aria-label="Tourism highlights carousel"
    >
      <div className="absolute inset-0 -z-20 flex transition-transform duration-[1400ms] ease-[cubic-bezier(0.76,0,0.24,1)] motion-reduce:transition-none" style={{ transform: `translateX(-${activeIndex * 100}%)` }}>
        {tourismSlides.map((slide) => (
          <div key={slide.title} className="relative min-w-full bg-cover bg-center" style={{ backgroundImage: `${slide.gradient}, url('${slide.image}')` }} />
        ))}
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(7,17,31,0)_62%,var(--brand-navy)_100%)]" />

      <div className="container-page relative flex min-h-[calc(100vh-117px)] flex-col justify-end gap-10 py-12 lg:pb-14 lg:pr-[760px] lg:pt-20 xl:pr-[780px]">
        <div key={activeSlide.title} className="tourism-fade-up max-w-3xl">
          <p className="text-sm font-black uppercase tracking-[0.24em] text-[var(--civic-gold)]">{activeSlide.tag}</p>
          <p className="mt-5 text-sm font-black uppercase tracking-[0.18em] text-sky-100">{String(activeIndex + 1).padStart(2, '0')} / {String(tourismSlides.length).padStart(2, '0')}</p>
          <h1 className="mt-4 font-serif text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl lg:text-7xl xl:text-8xl">{activeSlide.title}</h1>
          <h2 className="mt-5 text-xl font-black text-sky-100 sm:text-2xl">{activeSlide.subtitle}</h2>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-200 sm:text-lg sm:leading-9">{activeSlide.description}</p>

          <div className="mt-8 flex items-center gap-3">
            <button type="button" onClick={() => goToSlide(activeIndex - 1)} className="grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur transition-colors duration-200 hover:bg-white/20" aria-label="Previous tourism slide">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button type="button" onClick={() => goToSlide(activeIndex + 1)} className="grid h-12 w-12 place-items-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur transition-colors duration-200 hover:bg-white/20" aria-label="Next tourism slide">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </div>
        </div>

        <div key={`thumbs-${activeIndex}`} className="tourism-thumbnail-rail relative z-10 overflow-hidden lg:absolute lg:bottom-14 lg:right-8 lg:w-[720px] xl:right-10">
          <div className="flex gap-4 overflow-x-auto pb-2 pr-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:overflow-visible lg:pb-0">
          {visibleThumbnails.map(({ slide, index }, offset) => {
            const isActive = offset === 0;

            return (
              <button
                key={slide.title}
                type="button"
                onClick={() => goToSlide(index)}
                className={`group relative shrink-0 overflow-hidden rounded-[1.4rem] border text-left shadow-2xl shadow-black/25 backdrop-blur transition-all duration-500 hover:-translate-y-1 ${isActive ? 'h-64 w-52 border-[var(--civic-gold)] ring-2 ring-[var(--civic-gold)]/30 sm:h-72 sm:w-56' : 'mt-8 h-52 w-40 border-white/20 sm:h-56 sm:w-44'}`}
              >
                <div className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105" style={{ backgroundImage: `linear-gradient(to top, rgba(7,17,31,0.88), rgba(7,17,31,0.08)), url('${slide.image}')` }} />
                <div className="relative flex h-full flex-col justify-end p-4">
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--civic-gold)]">{String(index + 1).padStart(2, '0')}</p>
                  <p className={`${isActive ? 'text-lg' : 'text-sm'} mt-1 font-black leading-tight text-white`}>{slide.title}</p>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-200">{slide.subtitle}</p>
                  {isActive ? <div key={activeIndex} className={`mt-4 h-1 overflow-hidden rounded-full bg-white/20 ${stopped ? 'tourism-progress-paused' : ''}`}><div className="tourism-progress h-full rounded-full bg-[var(--civic-gold)]" /></div> : null}
                </div>
              </button>
            );
          })}
          </div>
        </div>
      </div>
    </section>
  );
}

function MapFocus({ coordinates }: { coordinates: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.setView(coordinates, 15, { animate: true });
  }, [coordinates, map]);

  return null;
}
