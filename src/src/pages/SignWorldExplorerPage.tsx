import React, { useMemo, useState } from 'react';
import {
  Globe2,
  Search,
  MapPin,
  ArrowLeftRight,
  BookOpen,
  Hand,
  Cpu,
  CheckCircle2,
  Compass,
  Languages,
} from 'lucide-react';
import {
  AlphabetHandedness,
  SignLanguageProfile,
  WORLD_SIGN_LANGUAGES,
  WorldRegion,
  projectLonLat,
} from '../services/signWorldData';

const REGIONS: WorldRegion[] = [
  'All',
  'Americas',
  'Europe',
  'Asia',
  'Middle East & Africa',
  'Oceania',
];

const HANDEDNESS_FILTERS: Array<'All' | AlphabetHandedness> = [
  'All',
  'One-Handed',
  'Two-Handed',
  'Syllabic / Hybrid',
];

// Simplified natural continent polygons mapped onto 960 x 460 equirectangular projection
const CONTINENT_PATHS: Array<{ id: string; label: string; d: string }> = [
  {
    id: 'north_america',
    label: 'North America',
    d: 'M 75,78 L 160,55 L 285,52 L 325,85 L 298,132 L 245,165 L 222,202 L 195,195 L 150,152 L 105,120 Z',
  },
  {
    id: 'south_america',
    label: 'South America',
    d: 'M 255,212 L 332,225 L 385,268 L 360,342 L 315,405 L 288,395 L 270,312 L 245,258 Z',
  },
  {
    id: 'europe',
    label: 'Europe',
    d: 'M 442,88 L 495,62 L 568,68 L 578,118 L 535,142 L 468,142 L 444,122 Z',
  },
  {
    id: 'uk',
    label: 'UK & Ireland',
    d: 'M 455,82 L 474,78 L 478,104 L 458,106 Z',
  },
  {
    id: 'africa',
    label: 'Africa',
    d: 'M 448,158 L 542,155 L 598,195 L 585,275 L 548,352 L 512,348 L 486,272 L 442,222 Z',
  },
  {
    id: 'asia',
    label: 'Asia',
    d: 'M 575,65 L 745,58 L 865,78 L 845,145 L 785,185 L 725,215 L 668,210 L 620,185 L 578,148 Z',
  },
  {
    id: 'japan',
    label: 'Japan',
    d: 'M 838,118 L 862,115 L 855,152 L 832,148 Z',
  },
  {
    id: 'australia',
    label: 'Oceania',
    d: 'M 775,278 L 875,275 L 892,338 L 822,355 L 772,324 Z',
  },
];

function markerColorByHandedness(type: AlphabetHandedness): string {
  if (type === 'One-Handed') return '#38BDF8';
  if (type === 'Two-Handed') return '#F59E0B';
  return '#C084FC';
}

export const SignWorldExplorerPage: React.FC = () => {
  const [regionFilter, setRegionFilter] = useState<WorldRegion>('All');
  const [handednessFilter, setHandednessFilter] = useState<'All' | AlphabetHandedness>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string>('asl');
  const [compareLeftId, setCompareLeftId] = useState<string>('asl');
  const [compareRightId, setCompareRightId] = useState<string>('ipsl');

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_SIGN_LANGUAGES.filter((lang) => {
      if (regionFilter !== 'All' && lang.region !== regionFilter) return false;
      if (handednessFilter !== 'All' && lang.alphabetType !== handednessFilter) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.countries.toLowerCase().includes(q) ||
        lang.family.toLowerCase().includes(q)
      );
    });
  }, [handednessFilter, regionFilter, searchQuery]);

  const selectedLang: SignLanguageProfile = useMemo(
    () =>
      WORLD_SIGN_LANGUAGES.find((l) => l.id === selectedId) ||
      filteredLanguages[0] ||
      WORLD_SIGN_LANGUAGES[0],
    [filteredLanguages, selectedId]
  );

  const compareLeft = useMemo(
    () => WORLD_SIGN_LANGUAGES.find((l) => l.id === compareLeftId) || WORLD_SIGN_LANGUAGES[0],
    [compareLeftId]
  );

  const compareRight = useMemo(
    () => WORLD_SIGN_LANGUAGES.find((l) => l.id === compareRightId) || WORLD_SIGN_LANGUAGES[1],
    [compareRightId]
  );

  const relatedProfiles = useMemo(
    () => WORLD_SIGN_LANGUAGES.filter((l) => selectedLang.relatedIds.includes(l.id)),
    [selectedLang.relatedIds]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Globe2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Sign Language World Explorer
            </h2>
            <p className="text-xs text-slate-400">
              Interactive global atlas of natural sign languages, linguistic families, one-handed vs. two-handed alphabets, and SIGNOVA AI compatibility
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search language, country, family..."
            className="w-full bg-[#0B1020] border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Filters Row */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {REGIONS.map((reg) => (
            <button
              key={reg}
              onClick={() => setRegionFilter(reg)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                regionFilter === reg
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#0B1020] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {reg}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {HANDEDNESS_FILTERS.map((hf) => (
            <button
              key={hf}
              onClick={() => setHandednessFilter(hf)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                handednessFilter === hf
                  ? 'bg-cyan-600/25 border border-cyan-500/50 text-cyan-300'
                  : 'bg-[#0B1020] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {hf === 'All' ? 'All Alphabets' : hf}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive World Map + Language Directory */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Map Visualization */}
        <div className="xl:col-span-8 bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Compass className="w-4 h-4 text-cyan-400" />
              <span>Global Sign Language Family Atlas</span>
            </h3>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
                <span>One-Handed Alphabet</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                <span>Two-Handed Alphabet</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400 inline-block" />
                <span>Syllabic / Hybrid</span>
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#050814] border border-slate-800 overflow-hidden">
            <svg
              viewBox="0 0 960 460"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Interactive Sign Language World Explorer Map"
            >
              {/* Latitude / Longitude Graticule */}
              {[90, 180, 270, 360].map((y) => (
                <line
                  key={`lat-${y}`}
                  x1={0}
                  y1={y}
                  x2={960}
                  y2={y}
                  stroke="rgba(56, 189, 248, 0.08)"
                  strokeWidth={1}
                />
              ))}
              {[160, 320, 480, 640, 800].map((x) => (
                <line
                  key={`lon-${x}`}
                  x1={x}
                  y1={0}
                  x2={x}
                  y2={460}
                  stroke="rgba(56, 189, 248, 0.08)"
                  strokeWidth={1}
                />
              ))}

              {/* Continent Silhouettes */}
              {CONTINENT_PATHS.map((c) => (
                <path
                  key={c.id}
                  d={c.d}
                  fill="#0F1B33"
                  stroke="rgba(56, 189, 248, 0.25)"
                  strokeWidth={1.2}
                />
              ))}

              {/* Historical / Linguistic Lineage Arcs for Selected Language */}
              {relatedProfiles.map((rel) => {
                const a = projectLonLat(selectedLang.lon, selectedLang.lat);
                const b = projectLonLat(rel.lon, rel.lat);
                const midX = (a.x + b.x) / 2;
                const midY = Math.min(a.y, b.y) - 42;
                return (
                  <path
                    key={`arc-${rel.id}`}
                    d={`M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`}
                    fill="none"
                    stroke="rgba(56, 189, 248, 0.55)"
                    strokeWidth={2}
                    strokeDasharray="6 5"
                  />
                );
              })}

              {/* Sign Language Location Pins */}
              {WORLD_SIGN_LANGUAGES.map((lang) => {
                const pos = projectLonLat(lang.lon, lang.lat);
                const isSelected = lang.id === selectedLang.id;
                const isVisible = filteredLanguages.some((f) => f.id === lang.id);
                const isRelated = selectedLang.relatedIds.includes(lang.id);
                const fill = markerColorByHandedness(lang.alphabetType);

                return (
                  <g
                    key={lang.id}
                    onClick={() => setSelectedId(lang.id)}
                    className="cursor-pointer"
                    opacity={isVisible ? 1 : 0.25}
                  >
                    {isSelected && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={19}
                        fill="none"
                        stroke={fill}
                        strokeWidth={2}
                        strokeOpacity={0.65}
                      />
                    )}
                    {isRelated && (
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={13}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth={1.2}
                        strokeDasharray="3 3"
                      />
                    )}
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={isSelected ? 8.5 : 6}
                      fill={fill}
                      stroke="#050814"
                      strokeWidth={2}
                    />
                    <text
                      x={pos.x}
                      y={pos.y - 12}
                      textAnchor="middle"
                      fill={isSelected ? '#FFFFFF' : '#CBD5E1'}
                      fontSize={isSelected ? 12 : 10}
                      fontWeight={isSelected ? '700' : '600'}
                      fontFamily="ui-monospace, monospace"
                    >
                      {lang.code}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-xs text-slate-400">
            Click any pin on the map to inspect its linguistic family, alphabet handedness, historical connections (dashed arcs), and common vocabulary.
          </p>
        </div>

        {/* Right: Filtered Global Directory */}
        <div className="xl:col-span-4 bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Languages className="w-4 h-4 text-blue-400" />
              <span>Sign Languages ({filteredLanguages.length})</span>
            </h3>
            <span className="text-xs text-slate-400">Select to explore</span>
          </div>

          <div className="space-y-2 max-h-[410px] overflow-y-auto pr-1">
            {filteredLanguages.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No sign languages matched your current region or search filter.
              </div>
            ) : (
              filteredLanguages.map((lang) => {
                const active = lang.id === selectedLang.id;
                return (
                  <button
                    key={lang.id}
                    onClick={() => setSelectedId(lang.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                      active
                        ? 'bg-blue-600/15 border-blue-500/45'
                        : 'bg-[#0B1020] border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {lang.name}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-cyan-300 shrink-0">
                        {lang.code}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                      <span className="truncate">{lang.countries}</span>
                      <span className="shrink-0 text-slate-300">{lang.alphabetType}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Selected Language Detailed Profile */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono font-bold text-cyan-300">{selectedLang.code}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedLang.region}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedLang.alphabetType} Alphabet</span>
            </div>
            <h3 className="text-2xl font-bold text-white tracking-tight">
              {selectedLang.name}
            </h3>
            <p className="text-xs text-slate-400">
              Native Name: <span className="text-slate-200">{selectedLang.nativeName}</span> ·{' '}
              Countries: <span className="text-slate-200">{selectedLang.countries}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setCompareLeftId('asl');
                setCompareRightId(selectedLang.id);
              }}
              className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold flex items-center space-x-1.5"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Compare with ASL below</span>
            </button>
          </div>
        </div>

        {/* Core Metadata Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-semibold text-cyan-400 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5" />
              <span>Linguistic Family &amp; Syntax</span>
            </div>
            <div className="text-sm font-bold text-white">{selectedLang.family}</div>
            <div className="text-xs text-slate-400">
              Word Order: <span className="text-slate-200">{selectedLang.wordOrder}</span>
            </div>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-semibold text-emerald-400 flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Legal &amp; Community Status</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{selectedLang.legalStatus}</p>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-semibold text-purple-400 flex items-center space-x-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>SIGNOVA AI Model Compatibility</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              {selectedLang.signovaCompatibility}
            </p>
          </div>
        </div>

        {/* History, Features, and Common Everyday Signs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-blue-400" />
                <span>Historical Origin &amp; Deaf Culture</span>
              </h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {selectedLang.originNote}
              </p>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                {selectedLang.culturalNotes}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white">Key Linguistic Features</h4>
              <ul className="space-y-2">
                {selectedLang.keyFeatures.map((feat, idx) => (
                  <li
                    key={idx}
                    className="text-xs sm:text-sm text-slate-300 bg-[#0B1020] border border-slate-800 rounded-xl px-3.5 py-2.5"
                  >
                    {feat}
                  </li>
                ))}
              </ul>
            </div>

            {relatedProfiles.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400">
                  Related / Historical Connection:
                </div>
                <div className="flex flex-wrap gap-2">
                  {relatedProfiles.map((rel) => (
                    <button
                      key={rel.id}
                      onClick={() => setSelectedId(rel.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#0B1020] border border-slate-700 hover:border-cyan-500/50 text-xs font-semibold text-cyan-300 transition-colors"
                    >
                      {rel.code} — {rel.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center space-x-2">
              <Hand className="w-4 h-4 text-cyan-400" />
              <span>Everyday Signs Reference ({selectedLang.code})</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedLang.commonSigns.map((item) => (
                <div
                  key={item.meaning}
                  className="bg-[#0B1020] border border-slate-800 rounded-xl p-3.5 space-y-1.5"
                >
                  <div className="text-xs font-bold text-cyan-300">{item.meaning}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.howToSign}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side World Sign Language Comparison */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <ArrowLeftRight className="w-4 h-4 text-cyan-400" />
              <span>Side-by-Side Sign Language Comparison</span>
            </h3>
            <p className="text-xs text-slate-400">
              Compare why spoken-language neighbors (like ASL vs. BSL) differ structurally, or inspect one-handed vs. two-handed alphabet geometry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={compareLeftId}
              onChange={(e) => setCompareLeftId(e.target.value)}
              className="bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
            >
              {WORLD_SIGN_LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} — {l.name}
                </option>
              ))}
            </select>

            <span className="text-xs text-slate-500 font-bold">vs</span>

            <select
              value={compareRightId}
              onChange={(e) => setCompareRightId(e.target.value)}
              className="bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
            >
              {WORLD_SIGN_LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.code} — {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-3 font-semibold w-44">Attribute</th>
                <th className="py-2.5 px-3 font-bold text-cyan-300">
                  {compareLeft.name} ({compareLeft.code})
                </th>
                <th className="py-2.5 px-3 font-bold text-purple-300">
                  {compareRight.name} ({compareRight.code})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-400">Region &amp; Countries</td>
                <td className="py-2.5 px-3">{compareLeft.countries}</td>
                <td className="py-2.5 px-3">{compareRight.countries}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-400">Linguistic Family</td>
                <td className="py-2.5 px-3">{compareLeft.family}</td>
                <td className="py-2.5 px-3">{compareRight.family}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-400">Alphabet System</td>
                <td className="py-2.5 px-3 font-semibold text-white">{compareLeft.alphabetType}</td>
                <td className="py-2.5 px-3 font-semibold text-white">{compareRight.alphabetType}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-400">Typical Word Order</td>
                <td className="py-2.5 px-3">{compareLeft.wordOrder}</td>
                <td className="py-2.5 px-3">{compareRight.wordOrder}</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-slate-400">SIGNOVA CV/ANN Fit</td>
                <td className="py-2.5 px-3">{compareLeft.signovaCompatibility}</td>
                <td className="py-2.5 px-3">{compareRight.signovaCompatibility}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
