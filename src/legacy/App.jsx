import React, { useState, useRef, useEffect } from "react";
import {
  Home,
  Search,
  ScanLine,
  QrCode,
  Bell,
  History,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowUpRight,
  ArrowRight,
  Plus,
  X,
  BriefcaseBusiness,
  Megaphone,
  Archive,
  Flower2,
  Award,
  Flame,
  Target,
  Package,
  MapPin,
  CalendarDays,
  Ruler,
  LayoutGrid,
  Rows3,
  Check,
  Download,
  Upload,
  Camera,
  Image as ImageIcon,
  File,
  Building2,
  TrendingUp,
  Users,
  Coins,
  ChartNoAxesCombined,
  Plane,
  Heart,
  Share2,
  CheckCheck,
  CheckCircle2,
  Maximize2,
  ShieldCheck,
  Map,
  Gift,
} from "./icons";
import {
  photo,
  initialProjects,
  tours,
  products,
  initialMemories,
  resources,
} from "./data";

const navigation = [
  { id: "home", label: "Home", icon: Home },
  { id: "portfolio", label: "My portfolio", icon: BriefcaseBusiness },
  { id: "marketing", label: "Marketing KPIs", icon: ChartNoAxesCombined },
  { id: "assets", label: "Assets library", icon: Archive },
  { id: "memories", label: "Memories", icon: Flower2 },
  { id: "coverage", label: "Coverage calculator", icon: Target },
  { id: "products", label: "Products", icon: Package },
  { id: "tours", label: "Tours & rewards", icon: Plane },
  { id: "history", label: "Points history", icon: History },
];
const quick = [
  { id: "portfolio", label: "Portfolio", icon: BriefcaseBusiness },
  { id: "marketing", label: "Marketing", icon: Megaphone },
  { id: "assets", label: "Assets", icon: Archive },
  { id: "memories", label: "Memories", icon: Flower2 },
  { id: "rewards", label: "Rewards", icon: Award },
  { id: "leads", label: "Hot leads", icon: Flame },
  { id: "coverage", label: "Coverage", icon: Target },
  { id: "products", label: "Products", icon: Package },
];
function useStored(key, initial) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      window.dispatchEvent(new Event("adhikar-storage-error"));
    }
  }, [key, value]);
  return [value, set];
}
const IconButton = ({ icon: Icon, label, onClick, className = "" }) => (
  <button
    className={`icon-btn ${className}`}
    aria-label={label}
    title={label}
    onClick={onClick}
  >
    <Icon size={20} />
  </button>
);
function SearchBox({
  value,
  onChange,
  placeholder = "Search...",
  autoFocus = false,
}) {
  return (
    <label className="search-box">
      <Search size={17} />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
      />
      {value && (
        <button onClick={() => onChange("")} aria-label="Clear search">
          <X size={15} />
        </button>
      )}
    </label>
  );
}
function Tabs({ items, value, onChange, className = "" }) {
  return (
    <div className={`tabs ${className}`} role="tablist">
      {items.map((x) => (
        <button
          key={x}
          role="tab"
          aria-selected={x === value}
          className={x === value ? "active" : ""}
          onClick={() => onChange(x)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
function Header({ title, subtitle, back, action, children, compact = false }) {
  return (
    <header className={`page-header ${compact ? "compact" : ""}`}>
      <div className="header-row">
        <IconButton icon={ArrowLeft} label="Go back" onClick={back} />
        <div className="header-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </header>
  );
}
function Empty({
  title = "No results found",
  text = "Try another search or filter.",
}) {
  return (
    <div className="empty">
      <Search size={32} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
function Status({ status }) {
  return (
    <span className={`status ${status.toLowerCase()}`}>
      <i />
      {status}
    </span>
  );
}
function TourCard({ tour, onClick, compact = false }) {
  return (
    <button
      className={`tour-card ${compact ? "compact" : ""}`}
      onClick={onClick}
    >
      <div className="tour-image">
        <img src={photo(tour.image)} alt={tour.name} />
        <span className={`tier ${tour.tier.toLowerCase()}`}>{tour.tier}</span>
      </div>
      <div className="tour-info">
        <small>{tour.category}</small>
        <h3>{tour.name}</h3>
        <div>
          <strong>
            {tour.points.toLocaleString()} <span>PTS</span>
          </strong>
          <span className="detail-link">
            Details <ChevronRight size={13} />
          </span>
        </div>
      </div>
    </button>
  );
}
const MONTHS = ["Oct", "Nov", "Dec", "Jan", "Feb", "Mar"];
function Chart({ kind = "line", title, data, max, unit = "" }) {
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((t) => Math.round(max * t));
  const last = data.length - 1;
  const pt = (v, i) => [(i / last) * 100, 100 - (v / max) * 100];
  const line = data.map((v, i) => pt(v, i).join(" ")).join(" L");
  return (
    <section className="chart-card">
      <h3>{title}</h3>
      <div className="chart">
        <div className="y-labels">
          {ticks.map((x) => (
            <span key={x}>{x.toLocaleString("en-IN")}</span>
          ))}
        </div>
        <div className="chart-plot">
          <div className="chart-grid">
            {ticks.map((x) => (
              <i key={x} />
            ))}
          </div>
          {kind === "line" ? (
            <>
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                role="img"
                aria-label={`${title}, October to March`}
              >
                <defs>
                  <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#ee5a2c" stopOpacity=".14" />
                    <stop offset="100%" stopColor="#ee5a2c" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={`M${line} L100 100 L0 100Z`} fill="url(#chartFill)" />
                <path
                  d={`M${line}`}
                  fill="none"
                  stroke="#ee5a2c"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {data.map((v, i) => {
                const [x, y] = pt(v, i);
                return (
                  <span
                    key={i}
                    className={`chart-dot ${i === last ? "current" : ""}`}
                    style={{ left: `${x}%`, top: `${y}%` }}
                    title={`${MONTHS[i]}: ${v.toLocaleString("en-IN")}${unit}`}
                  />
                );
              })}
            </>
          ) : (
            <div className="chart-bars">
              {data.map((v, i) => (
                <div
                  key={i}
                  className={i === last ? "current" : ""}
                  style={{ height: `${(v / max) * 100}%` }}
                  title={`${MONTHS[i]}: ${v.toLocaleString("en-IN")}${unit}`}
                />
              ))}
            </div>
          )}
          <div className="x-labels">
            {MONTHS.map((x) => (
              <span key={x}>{x}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
function HomePage({ go, points, openTour, name = "Atul Yadav" }) {
  const carousel = useRef(null);
  return (
    <>
      <div className="home-orange">
        <div className="greeting">
          <button
            className="avatar-btn"
            onClick={() => go("profile")}
            aria-label="Open profile"
          >
            <img src={photo("avatar")} alt="Atul Yadav" />
          </button>
          <div>
            <h1>Hello, {name.split(" ")[0]}</h1>
            <p>{greeting()}</p>
          </div>
          <IconButton
            icon={Bell}
            label="Notifications"
            onClick={() => go("alerts")}
          />
        </div>
        <div className="points-block">
          <p>Available points</p>
          <div>
            {points.toLocaleString()} <span>PTS</span>
          </div>
          <button onClick={() => go("rewards")}>Redeem points</button>
        </div>
      </div>
      <div className="home-white">
        <button className="analytics-banner" onClick={() => go("marketing")}>
          <div>
            <strong>View Analytics</strong>
            <span>Points up 14% vs last month</span>
          </div>
          <ArrowRight size={24} />
        </button>
        <section className="quick-section">
          <h2>Quick access</h2>
          <div className="quick-grid">
            {quick.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => go(id)}>
                <span>
                  <Icon size={26} weight="duotone" />
                </span>
                <small>{label}</small>
              </button>
            ))}
          </div>
        </section>
        <section className="home-tours">
          <div className="section-row">
            <h2>Tours</h2>
            <div className="carousel-controls">
              <IconButton
                icon={ChevronLeft}
                label="Previous tour"
                onClick={() =>
                  carousel.current.scrollBy({ left: -286, behavior: "smooth" })
                }
              />
              <IconButton
                className="orange"
                icon={ChevronRight}
                label="Next tour"
                onClick={() =>
                  carousel.current.scrollBy({ left: 286, behavior: "smooth" })
                }
              />
            </div>
          </div>
          <div className="tour-carousel" ref={carousel}>
            {tours.map((t) => (
              <TourCard key={t.id} tour={t} onClick={() => openTour(t)} />
            ))}
          </div>
        </section>
        <div className="home-footer">
          <ShieldCheck size={16} /> Points are saved on this device
        </div>
      </div>
    </>
  );
}
function Portfolio({ projects, go, onAdd, onProject }) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [grid, setGrid] = useState(false);
  const list = projects.filter(
    (p) =>
      (filter === "All" || p.status === filter) &&
      `${p.name} ${p.location}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <Header
        title="My portfolio"
        back={go.back}
        action={
          <button className="header-action" onClick={onAdd}>
            <Plus size={15} /> Add project
          </button>
        }
      >
        <div className="stat-grid portfolio-stats">
          {[
            [BriefcaseBusiness, "101", "Total"],
            [Building2, "55", "Ongoing"],
            [Ruler, "1.2L", "Sq ft"],
          ].map(([I, v, l]) => (
            <div key={l}>
              <I size={20} />
              <strong>
                {l === "Total" ? 101 + Math.max(0, projects.length - 8) : v}
              </strong>
              <small>{l}</small>
            </div>
          ))}
        </div>
      </Header>
      <main className="content rounded-top portfolio-content">
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search projects..."
        />
        <div className="filter-row">
          <Tabs
            items={["All", "Ongoing", "Completed"]}
            value={filter}
            onChange={setFilter}
          />
          <div className="view-toggle">
            <IconButton
              className={!grid ? "selected" : ""}
              icon={Rows3}
              label="List view"
              onClick={() => setGrid(false)}
            />
            <IconButton
              className={grid ? "selected" : ""}
              icon={LayoutGrid}
              label="Grid view"
              onClick={() => setGrid(true)}
            />
          </div>
        </div>
        <div className={`projects ${grid ? "grid" : ""}`}>
          {list.map((p) => (
            <button
              className="project-card"
              key={p.id}
              onClick={() => onProject(p)}
            >
              <div className="project-image">
                <img
                  src={p.photo || photo(p.image)}
                  alt={p.name}
                  loading="lazy"
                />
                <Status status={p.status} />
              </div>
              <div className="project-info">
                <h3>{p.name}</h3>
                <p>
                  <MapPin size={13} />
                  {p.location}
                </p>
                <div className="project-meta">
                  <span>
                    <CalendarDays size={14} />
                    {p.date}
                  </span>
                  <span>
                    <Ruler size={14} />
                    {p.area} sq ft
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
        {!list.length && <Empty />}
      </main>
      <button className="floating-button" onClick={onAdd}>
        <Plus size={18} /> Add project
      </button>
    </>
  );
}
function ProjectPage({ project: p, go, openImage, notify }) {
  const [tab, setTab] = useState("Overview");
  return (
    <>
      <div
        className="project-hero"
        style={{
          backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.68),transparent 75%),url("${p.photo || photo(p.image)}")`,
        }}
      >
        <div className="hero-actions">
          <IconButton
            icon={ArrowLeft}
            label="Go back"
            onClick={go.back}
          />
          <div>
            <IconButton
              icon={Share2}
              label="Share project"
              onClick={() => {
                navigator.clipboard?.writeText(
                  `${window.location.origin}/#portfolio`,
                );
                notify("Portfolio link copied");
              }}
            />
            <IconButton
              icon={Download}
              label="Download project summary"
              onClick={() =>
                downloadText(
                  `${p.name}-summary.txt`,
                  `${p.name}\n${p.location}\nStatus: ${p.status}\nBuilt area: ${p.area} sq ft\nArchitect: Swapnil Jaggi\n\n${projectDescription}`,
                )
              }
            />
          </div>
        </div>
        <div className="hero-title">
          <Status status={p.status} />
          <h1>{p.name}</h1>
          <p>
            <MapPin size={14} />
            {p.location}
            <button
              onClick={() =>
                openImage({ image: p.photo || photo(p.image), title: p.name })
              }
            >
              <ImageIcon size={13} /> 1 / 24
            </button>
          </p>
        </div>
      </div>
      <div className="project-detail-body">
        <div className="architect-row">
          <div className="laurels">
            <img
              src={photo("ce790b407d58655f93e2d4a466447c40803538b7")}
              alt=""
            />
            <strong>
              Luxury
              <br />
              Residential
            </strong>
            <img
              src={photo("ce790b407d58655f93e2d4a466447c40803538b7")}
              alt=""
            />
          </div>
          <div className="architect">
            <img src={photo("architect")} alt="Architect Swapnil Jaggi" />
            <div>
              <small>Architect</small>
              <strong>Swapnil Jaggi</strong>
              <small>15+ Years of Experience</small>
            </div>
          </div>
        </div>
        <div className="project-facts">
          {[
            [Building2, "4 BHK", "Apartment"],
            [
              MapPin,
              p.location.split(",")[0],
              p.location.split(",")[1] || "India",
            ],
            [Ruler, p.area + " sq ft", "Built area"],
            [CalendarDays, "11 months", "Completion"],
          ].map(([I, v, l]) => (
            <div key={l}>
              <I size={18} />
              <strong>{v}</strong>
              <small>{l}</small>
            </div>
          ))}
        </div>
        <Tabs
          className="line-tabs"
          items={["Overview", "Gallery", "Products"]}
          value={tab}
          onChange={setTab}
        />
        <div className="project-tab-content">
          {tab === "Overview" ? (
            <>
              <h3>About the project</h3>
              <p className="body-copy">{p.description || projectDescription}</p>
              <div className="mini-facts">
                {[
                  [Home, "Residential", "Project type"],
                  [Heart, "Luxury", "Level"],
                  [Award, "Premium", "Work cohort"],
                ].map(([I, v, l]) => (
                  <div key={l}>
                    <I size={19} />
                    <span>
                      <strong>{v}</strong>
                      <small>{l}</small>
                    </span>
                  </div>
                ))}
              </div>
              <div className="timeline-horizontal">
                {["Planning", "Construction", "Finishing", "Completed"].map(
                  (x, i) => (
                    <div key={x}>
                      <span>
                        <Check size={15} />
                      </span>
                      <strong>{x}</strong>
                      <small>
                        {["Jan 2024", "Mar 2024", "Aug 2025", "Feb 2026"][i]}
                      </small>
                    </div>
                  ),
                )}
              </div>
              <h3>Amenities</h3>
              <div className="amenities">
                {[
                  "Roof top",
                  "Facade",
                  "Parking area",
                  "Rooms",
                  "Swimming pool",
                ].map((x, i) => (
                  <span key={x}>
                    <Building2 size={17} />
                    {x}
                  </span>
                ))}
              </div>
              <div className="owner-card">
                <img src={photo("owner")} alt="Project owner" />
                <div>
                  <small>Owner</small>
                  <h3>Manish Nagpal</h3>
                  <p>Lawyer, High Court (Chhattisgarh)</p>
                </div>
              </div>
              <button
                className="outline-button full"
                onClick={() => go("consumption")}
              >
                <ChartNoAxesCombined size={17} /> View adhesive consumption
              </button>
            </>
          ) : tab === "Gallery" ? (
            <>
              <h3>Project tour</h3>
              <div className="room-thumbs">
                {["living", "kitchen", "bedroom"].map((x, i) => (
                  <button
                    key={x}
                    onClick={() =>
                      document
                        .getElementById("room-" + x)
                        ?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                  >
                    <img src={photo(x)} alt={x} />
                    <span>{["Living room", "Kitchen", "Bedroom"][i]}</span>
                  </button>
                ))}
              </div>
              {["living", "kitchen", "bedroom"].map((x, i) => (
                <section id={"room-" + x} className="room-section" key={x}>
                  <h4>{["Living room", "Full kitchen", "Bedroom"][i]}</h4>
                  <p>
                    {
                      [
                        "Luxury room with dynamic features and natural light.",
                        "Kitchen area with new German technology and designs.",
                        "A quiet space, thoughtfully designed for comfort.",
                      ][i]
                    }
                  </p>
                  <button
                    onClick={() =>
                      openImage({
                        image: photo(x),
                        title: ["Living room", "Kitchen", "Bedroom"][i],
                      })
                    }
                  >
                    <img src={photo(x)} alt={x} />
                    <span>
                      <Maximize2 size={18} />
                    </span>
                  </button>
                </section>
              ))}
            </>
          ) : (
            <>
              <h3>Products used</h3>
              {["k90", "k60"]
                .map((id) => products.find((x) => x.id === id))
                .map((p, i) => (
                  <div className="used-product" key={p.id}>
                    <img
                      className="material-photo"
                      src={photo(i ? "kitchen" : "living")}
                      alt={i ? "Vitrified tiles" : "Big onyx marble"}
                    />
                    <h4>{i ? "Vitrified tiles" : "Big onyx marble"}</h4>
                    <p>{i ? "Best for kitchen area" : "Premium Marble"}</p>
                    <button onClick={() => go("consumption")}>
                      <img src={photo(p.id)} alt={p.name} />
                      <div>
                        <h3>{p.name}</h3>
                        <small>
                          {p.type}
                          <br />
                          C2TE S1
                        </small>
                      </div>
                      <ChevronRight size={18} />
                    </button>
                  </div>
                ))}
            </>
          )}
        </div>
      </div>
    </>
  );
}
const projectDescription =
  "Evergreen apartment is a premium residential project offering spacious 2 & 3 BHK homes with modern amenities. Located in the heart of Mumbai, it provides excellent connectivity and a serene living experience.";
function Marketing({ go }) {
  return (
    <>
      <Header
        title="Marketing KPIs"
        subtitle="Your performance overview"
        back={go.back}
      />
      <main className="content rounded-top">
        <div className="kpi-grid">
          {[
            [Users, 47, "Leads generated", "green"],
            [Coins, "12,940", "Points earned", "orange"],
            [MapPin, 446, "Site visits", "green"],
            [Package, 54, "Products promoted", "purple"],
            [Building2, 77, "Projects converted", "green"],
            [Plane, "74%", "Tour eligibility", "orange"],
          ].map(([I, v, l, c]) => (
            <div className="kpi" key={l}>
              <div>
                <span className={c}>
                  <I size={19} />
                </span>
              </div>
              <strong>{v}</strong>
              <small>{l}</small>
            </div>
          ))}
        </div>
        <div className="progress-card">
          <div>
            <h3>
              <Plane size={16} /> Tour eligibility progress
            </h3>
            <strong>74%</strong>
          </div>
          <div className="progress">
            <span style={{ width: "74%" }} />
          </div>
          <p>Complete 4 more projects to unlock your next tour reward</p>
        </div>
        <Chart title="Monthly points growth" data={[1380, 1620, 1560, 2602, 2700, 3078]} max={4000} unit=" pts" />
        <Chart kind="bar" title="Projects completed per month" data={[2, 4, 3, 5, 6, 8]} max={8} unit=" projects" />
        <div className="insight">
          <TrendingUp size={21} />
          <div>
            <strong>Points are growing</strong>
            <p>You earned 14% more points in March than in February.</p>
          </div>
        </div>
      </main>
    </>
  );
}
function Assets({ go }) {
  const [query, setQuery] = useState(""),
    [tab, setTab] = useState("All");
  const list = resources.filter(
    (x) =>
      (tab === "All" || tab === x.category) &&
      `${x.title} ${x.tag}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <Header title="Assets library" back={go.back}>
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search assets..."
        />
      </Header>
      <main className="content rounded-top">
        <div className="resource-intro">
          <small>Resource library</small>
          <h2>Marketing assets</h2>
          <p>
            High-quality promotional materials to help you close more deals and
            build professional brand authority in the field.
          </p>
        </div>
        <Tabs
          items={["All", "TDS", "Brochure", "Branding", "Posters"]}
          value={tab}
          onChange={setTab}
        />
        <div className="resource-list">
          {list.map((r) => (
            <article className="resource-card" key={r.title}>
              <div className="resource-image">
                <img src={photo(r.image)} alt={r.title} loading="lazy" />
                <span>{r.tag}</span>
              </div>
              <div className="resource-info">
                <h3>{r.title}</h3>
                <p>{r.meta}</p>
                <button
                  className="outline-button full"
                  onClick={() =>
                    downloadText(`${r.title}.html`, resourceDocument(r))
                  }
                >
                  <Download size={16} /> Download
                </button>
                <small className="download-note">Preview resource · HTML</small>
              </div>
            </article>
          ))}
        </div>
        {!list.length && <Empty />}
      </main>
    </>
  );
}
function Memories({ go, memories, onUpload, openImage, gallery = false }) {
  const [query, setQuery] = useState(""),
    [tab, setTab] = useState("All");
  const galleryTabs = [
    "All",
    "Party (Solo)",
    "Formal (Solo)",
    "Activity (Solo)",
    "Party (Group)",
    "Formal (Group)",
    "Activity (Group)",
  ];
  let list = memories.filter(
    (x) =>
      x.name.toLowerCase().includes(query.toLowerCase()) &&
      (tab === "All" ||
        tab === x.type ||
        (gallery &&
          ((tab.includes("Formal") && x.image === "award") ||
            (tab.includes("Activity") && x.type === "Tours") ||
            (tab.includes("Party") && x.type === "Events")))),
  );
  return (
    <>
      <Header
        title={gallery ? "My gallery" : "Memories"}
        back={go.back}
        action={
          <button className="header-action" onClick={onUpload}>
            <Upload size={14} /> Upload
          </button>
        }
      >
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search memories..."
        />
      </Header>
      <main className="content rounded-top">
        <div className="resource-intro">
          <small>{gallery ? "Your photos" : "Your memories"}</small>
          <h2>{gallery ? "Full gallery" : "Photo gallery"}</h2>
          <p>Photos from events, tours and milestones you have saved.</p>
        </div>
        <Tabs
          className={gallery ? "wrap-tabs" : ""}
          items={gallery ? galleryTabs : ["All", "Events", "Tours"]}
          value={tab}
          onChange={setTab}
        />
        <div className="memory-grid">
          {list.map((m) => (
            <button
              key={m.id}
              onClick={() =>
                openImage({
                  image: m.photo || photo(m.image),
                  title: m.name,
                  date: m.date,
                })
              }
            >
              <img
                src={m.photo || photo(m.image)}
                alt={m.name}
                loading="lazy"
              />
              <div>
                <h3>{m.name}</h3>
                <small>{m.date}</small>
              </div>
            </button>
          ))}
        </div>
        {!list.length && <Empty />}
        <button className="outline-button full" onClick={onUpload}>
          <Upload size={16} /> Upload a memory
        </button>
        {!gallery && (
          <>
            <div className="resource-intro timeline-intro">
              <h2>Milestone timeline</h2>
              <p>Celebrating your journey, one achievement at a time.</p>
            </div>
            <div className="milestone-list">
              {[
                ["Reached Gold tier", "March 2023", Award],
                ["10,000 Points Milestone", "July 2023", Coins],
                ["25 Projects Completed", "November 2023", Building2],
                ["First reward redeemed: Goa trip", "May 2024", Plane],
                ["30 Projects Milestone", "September 2024", Award],
              ].map(([t, d, I]) => (
                <div key={t}>
                  <span>
                    <I size={18} />
                  </span>
                  <div>
                    <strong>{t}</strong>
                    <small>{d}</small>
                  </div>
                  <Check size={16} />
                </div>
              ))}
            </div>
            <button className="text-button full" onClick={() => go("gallery")}>
              View my full gallery <ChevronRight size={15} />
            </button>
          </>
        )}
      </main>
    </>
  );
}
function Coverage({ go, initialProduct }) {
  const [step, setStep] = useState(initialProduct ? 2 : 1),
    [product, setProduct] = useState(initialProduct || products[0]),
    [size, setSize] = useState(20),
    [dims, setDims] = useState({ tw: "", tl: "", fw: "", fl: "", th: "" }),
    [error, setError] = useState("");
  const field = (key, label, unit) => (
    <label className="field">
      <span>{label}</span>
      <div className="unit-input">
        <input
          type="number"
          min="0.01"
          step="any"
          inputMode="decimal"
          value={dims[key]}
          onChange={(e) => setDims({ ...dims, [key]: e.target.value })}
          placeholder="0"
          required
        />
        <span>{unit}</span>
      </div>
    </label>
  );
  let area = (+dims.fw || 0) * (+dims.fl || 0),
    kg = area * 0.092903 * (+dims.th || 0) * product.rate,
    bags = Math.ceil(kg / size);
  return (
    <>
      <Header
        title="Coverage calculator"
        subtitle="Calculate your coverage"
        back={() => (step > 1 ? setStep(step - 1) : go.back())}
      >
        <div className="step-label">Step {step} of 4</div>
        <div className="steps">
          {[1, 2, 3, 4].map((n) => (
            <i key={n} className={step >= n ? "filled" : ""} />
          ))}
        </div>
      </Header>
      <main className="content rounded-top calculator">
        {step === 1 ? (
          <>
            <div className="section-intro">
              <h2>Select a product</h2>
              <p>Choose the right product for your project.</p>
            </div>
            <div className="product-select-grid">
              {products.map((p) => (
                <button
                  key={p.id}
                  className={product.id === p.id ? "selected" : ""}
                  onClick={() => setProduct(p)}
                >
                  <img src={photo(p.id)} alt={p.name} />
                  <strong>{p.name}</strong>
                  <small>{p.desc}</small>
                  <span className="selection-check">
                    {product.id === p.id && <Check size={12} />}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : step === 2 ? (
          <>
            <div className="section-intro">
              <h2>Enter dimensions</h2>
              <p>Provide floor and tile measurements</p>
            </div>
            <form
              id="dimensions"
              onSubmit={(e) => {
                e.preventDefault();
                if (
                  Object.values(dims).some(
                    (x) => !Number.isFinite(+x) || +x <= 0,
                  )
                ) {
                  setError("Please enter valid dimensions greater than zero.");
                  return;
                }
                setError("");
                setStep(3);
              }}
            >
              <h3>Tile dimension</h3>
              <div className="field-pair">
                {field("tl", "Length", "mm")}
                {field("tw", "Width", "mm")}
              </div>
              <h3>Floor area</h3>
              <div className="field-pair">
                {field("fl", "Length", "ft")}
                {field("fw", "Width", "ft")}
              </div>
              <h3>Adhesive thickness</h3>
              {field("th", "Height", "mm")}
              <h3>Bag size</h3>
              <div className="bag-options">
                {[20, 50].map((v) => (
                  <button
                    type="button"
                    key={v}
                    className={size === v ? "active" : ""}
                    onClick={() => setSize(v)}
                  >
                    {v} kg {size === v && <CheckCircle2 size={16} />}
                  </button>
                ))}
              </div>
              {error && <p className="form-error">{error}</p>}
            </form>
          </>
        ) : step === 3 ? (
          <>
            <div className="section-intro">
              <h2>Review your calculation</h2>
              <p>Confirm your measurements before calculating.</p>
            </div>
            <div className="selected-product">
              <img src={photo(product.id)} alt={product.name} />
              <div>
                <h2>{product.name}</h2>
                <p>{product.desc}</p>
              </div>
              <CheckCircle2 size={19} />
            </div>
            <dl className="summary-list">
              <div>
                <dt>Tile dimension</dt>
                <dd>
                  {dims.tl} × {dims.tw} mm
                </dd>
              </div>
              <div>
                <dt>Floor area</dt>
                <dd>{area.toLocaleString()} sq ft</dd>
              </div>
              <div>
                <dt>Adhesive thickness</dt>
                <dd>{dims.th} mm</dd>
              </div>
              <div>
                <dt>Bag size</dt>
                <dd>{size} kg</dd>
              </div>
            </dl>
            <p className="calculation-note">
              Estimated consumption uses {product.rate} kg/m² per mm of adhesive
              thickness. Actual coverage varies with the surface and
              application.
            </p>
          </>
        ) : (
          <>
            <div className="calculation-success">
              <span>
                <Check size={30} />
              </span>
              <h2>Calculation completed</h2>
              <p>Based on your input dimensions</p>
            </div>
            <div className="result-product">
              <img src={photo(product.id)} alt={product.name} />
              <div>
                <p>Bags required</p>
                <strong>{bags.toLocaleString()}</strong>
                <p>Bags ({size}kg each)</p>
              </div>
            </div>
            <dl className="summary-list">
              <div>
                <dt>Tile dimension</dt>
                <dd>
                  {dims.tl} × {dims.tw} mm
                </dd>
              </div>
              <div>
                <dt>Floor area</dt>
                <dd>{area.toFixed(2)} sq ft</dd>
              </div>
              <div>
                <dt>Adhesive thickness</dt>
                <dd>{dims.th} mm</dd>
              </div>
              <div>
                <dt>Total adhesive</dt>
                <dd>{kg.toFixed(1)} kg</dd>
              </div>
            </dl>
            <p className="calculation-note">
              This is an estimate. Allow for surface conditions and wastage when
              ordering.
            </p>
            <button
              className="outline-button full"
              onClick={() =>
                downloadText(
                  "adhikar-coverage-estimate.txt",
                  `${product.name} coverage estimate\nFloor area: ${area.toFixed(2)} sq ft\nTile: ${dims.tl} × ${dims.tw} mm\nThickness: ${dims.th} mm\nEstimated adhesive: ${kg.toFixed(1)} kg\nBags: ${bags} × ${size} kg\nConsumption rate: ${product.rate} kg/m²/mm\n\nActual coverage varies with the surface and application.`,
                )
              }
            >
              <Download size={16} /> Download estimate
            </button>
          </>
        )}
      </main>
      <div className="sticky-action">
        {step === 2 ? (
          <button
            className="primary-button full"
            type="submit"
            form="dimensions"
          >
            Review dimensions <ChevronRight size={17} />
          </button>
        ) : (
          <button
            className="primary-button full"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              if (step === 4) {
                setStep(1);
                setDims({ tw: "", tl: "", fw: "", fl: "", th: "" });
              } else setStep(step + 1);
            }}
          >
            {step === 1
              ? "Continue"
              : step === 3
                ? "Calculate coverage"
                : "Calculate again"}
            <ChevronRight size={17} />
          </button>
        )}
      </div>
    </>
  );
}
function Tours({ go, openTour, points, rewards = false, redemptions }) {
  const [filter, setFilter] = useState("All");
  return (
    <>
      <Header
        title={rewards ? "Rewards" : "Explore tours"}
        subtitle={
          rewards
            ? "Your hard work, beautifully rewarded"
            : "Extraordinary experiences await"
        }
        back={go.back}
      >
        <div className="rewards-balance">
          <Gift size={28} />
          <div>
            <small>Available points</small>
            <strong>
              {points.toLocaleString()} <span>PTS</span>
            </strong>
          </div>
        </div>
      </Header>
      <main className="content rounded-top">
        <div className="section-row">
          <h2>{rewards ? "Your next reward" : "Find your next escape"}</h2>
          <span className="count-badge">{tours.length}</span>
        </div>
        <Tabs
          items={["All", "National", "International"]}
          value={filter}
          onChange={setFilter}
        />
        <div className="tour-list">
          {tours
            .filter(
              (t) =>
                filter === "All" ||
                (filter === "National" ? t.id === "goa" : t.id !== "goa"),
            )
            .map((t) => (
              <TourCard key={t.id} tour={t} onClick={() => openTour(t)} />
            ))}
        </div>
        {redemptions.length > 0 && (
          <div className="redemptions">
            <h3>Your claimed rewards</h3>
            {redemptions.map((r, i) => (
              <div key={i}>
                <CheckCircle2 size={19} />
                <div>
                  <strong>{r.name}</strong>
                  <small>Claim saved · {r.date}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
function TourDetail({ tour: t, go, claim, points, saved, setSaved }) {
  const isGoa = t.id === "goa";
  const isSaved = saved.includes(t.id);
  const short = Math.max(0, t.points - points);
  return (
    <>
      <div
        className="tour-hero"
        style={{
          backgroundImage: `linear-gradient(0deg,rgba(0,0,0,.65),transparent 80%),url("${photo(t.image)}")`,
        }}
      >
        <div className="hero-actions">
          <IconButton
            icon={ArrowLeft}
            label="Go back"
            onClick={go.back}
          />
          <IconButton
            icon={Heart}
            label={isSaved ? "Unsave tour" : "Save tour"}
            className={isSaved ? "saved" : ""}
            onClick={() =>
              setSaved(isSaved ? saved.filter((x) => x !== t.id) : [...saved, t.id])
            }
          />
        </div>
        <div className="hero-title">
          <small className="tour-country">
            <Plane size={13} /> {isGoa ? "National" : "International"}
          </small>
          <h1>{t.name}</h1>
          <p>
            <MapPin size={14} />
            {t.location} <span>·</span> 3N / 4D <span>·</span> Couple
          </p>
        </div>
      </div>
      <main className="content tour-detail">
        <div className="required-points">
          <small>Points required</small>
          <strong>
            <Coins size={18} /> {t.points.toLocaleString()} PTS
          </strong>
          <p>
            {short
              ? `You need ${short.toLocaleString("en-IN")} more points to claim this tour.`
              : "You have enough points to claim this tour."}
          </p>
        </div>
        <h2>Places to visit</h2>
        <div className="places-carousel">
          {(isGoa
            ? [
                [
                  "Baga Beach",
                  "Best place to swim & enjoy with friends",
                  "beach",
                ],
                [
                  "Chapora Fort",
                  "Historic site with panoramic sea views",
                  "fort",
                ],
                ["Calangute Beach", "Water sports and lively nightlife", "sea"],
              ]
            : [
                [t.name, "Explore the highlights of your destination", t.image],
                [
                  "Local experiences",
                  "Discover the culture, sights and flavors",
                  "paris",
                ],
              ]
          ).map(([n, d, img]) => (
            <div key={n}>
              <img src={photo(img)} alt={n} />
              <h3>{n}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
        <h2>Activities</h2>
        <div className="activity-chips">
          {(isGoa
            ? [
                "Water sports",
                "Beach bonfire",
                "Spice farm tour",
                "Night market",
                "Sunset cruise",
              ]
            : [
                "City tour",
                "Local dining",
                "Sightseeing",
                "Shopping",
                "Cultural tour",
              ]
          ).map((x, i) => (
            <span key={x}>
              {i % 2 ? <Map size={14} /> : <Plane size={14} />} {x}
            </span>
          ))}
        </div>
        <h2>Food</h2>
        <div className="food-list">
          {[
            ["Seafood platter", "Fresh catch, grilled & fried"],
            ["Tropical fruit salad", "Mango, pineapple, and kiwi mix"],
            ["Spicy tuna roll", "Sushi roll with a kick of chili"],
          ].map(([n, d]) => (
            <div key={n}>
              <span>
                <Check size={14} />
              </span>
              <div>
                <strong>{n}</strong>
                <p>{d}</p>
              </div>
            </div>
          ))}
        </div>
        <h2>Stay</h2>
        <article className="stay-card">
          <img src={photo("bedroom")} alt="Resort room" />
          <h3>Palm &amp; Sun beach resort</h3>
          <p>Five-star stay, pool-facing room, AC and Wi-Fi</p>
        </article>
      </main>
      <div className="sticky-action">
        <button
          className="primary-button full"
          disabled={points < t.points}
          onClick={() => claim(t)}
        >
          {points < t.points
            ? "Not enough points"
            : `Claim this tour · ${t.points.toLocaleString()} PTS`}
        </button>
      </div>
    </>
  );
}
const baseTransactions = [
  { id: "b1", type: "Earned", points: 500, ref: "INV/2026/MAR/004", month: "March 2026", date: "29 Mar · 10:10 pm" },
  { id: "b2", type: "Redeemed", points: 200, ref: "TOUR/2026/MAR/003", month: "March 2026", date: "27 Mar · 08:35 pm" },
  { id: "b3", type: "Earned", points: 500, ref: "INV/2026/MAR/002", month: "March 2026", date: "22 Mar · 04:20 pm" },
  { id: "b4", type: "Earned", points: 200, ref: "INV/2026/MAR/001", month: "March 2026", date: "09 Mar · 06:12 pm" },
  { id: "b5", type: "Earned", points: 500, ref: "INV/2026/MAR/000", month: "March 2026", date: "02 Mar · 11:59 am" },
  { id: "b6", type: "Earned", points: 500, ref: "INV/2026/FEB/004", month: "February 2026", date: "26 Feb · 10:10 pm" },
  { id: "b7", type: "Redeemed", points: 200, ref: "TOUR/2026/FEB/003", month: "February 2026", date: "21 Feb · 08:35 pm" },
  { id: "b8", type: "Earned", points: 500, ref: "INV/2026/FEB/002", month: "February 2026", date: "15 Feb · 04:20 pm" },
  { id: "b9", type: "Earned", points: 200, ref: "INV/2026/FEB/001", month: "February 2026", date: "08 Feb · 06:12 pm" },
  { id: "b10", type: "Earned", points: 500, ref: "INV/2026/FEB/000", month: "February 2026", date: "03 Feb · 11:59 am" },
];
function PointsHistory({ go, transactions = [], points = 45950 }) {
  const [tab, setTab] = useState("All"),
    [query, setQuery] = useState("");
  const list = [
    ...transactions.map((t) => ({ ...t, month: "Today" })),
    ...baseTransactions,
  ].filter(
    (x) =>
      (tab === "All" || x.type === tab) &&
      `${x.ref} Points ${x.type}`.toLowerCase().includes(query.toLowerCase()),
  );
  const groups = [];
  list.forEach((t) => {
    let g = groups.find((x) => x.month === t.month);
    if (!g) groups.push((g = { month: t.month, items: [] }));
    g.items.push(t);
  });
  const sum = (items, type) =>
    items.filter((t) => t.type === type).reduce((n, t) => n + t.points, 0);
  const sumAll = (type) => sum(transactions, type);
  return (
    <>
      <Header
        title="Points history"
        subtitle="Everything you have earned and redeemed"
        back={go.back}
      >
        <div className="history-stats">
          {[
            ["Earned", (48850 + sumAll("Earned")).toLocaleString("en-IN")],
            ["Balance", points.toLocaleString("en-IN")],
            ["Redeemed", (2900 + sumAll("Redeemed")).toLocaleString("en-IN")],
          ].map(([l, v]) => (
            <div key={l}>
              <small>{l}</small>
              <strong>{v}</strong>
              <span>PTS</span>
            </div>
          ))}
        </div>
        <SearchBox value={query} onChange={setQuery} placeholder="Search reference" />
      </Header>
      <main className="content rounded-top">
        <Tabs
          items={["All", "Earned", "Redeemed"]}
          value={tab}
          onChange={setTab}
        />
        {groups.length ? (
          groups.map((g) => (
            <section key={g.month}>
              <div className="month-label">
                <strong>{g.month}</strong>
                <span />
                <small>
                  {sum(g.items, "Earned")
                    ? `+${sum(g.items, "Earned").toLocaleString("en-IN")} earned`
                    : `−${sum(g.items, "Redeemed").toLocaleString("en-IN")} redeemed`}
                </small>
              </div>
              {g.items.map((t) => (
                <div key={t.id} className={`transaction ${t.type.toLowerCase()}`}>
                  <span className="transaction-icon">
                    {t.type === "Earned" ? (
                      <ArrowUpRight size={18} />
                    ) : (
                      <Gift size={18} />
                    )}
                  </span>
                  <div>
                    <strong>Points {t.type.toLowerCase()}</strong>
                    <small>{t.ref}</small>
                  </div>
                  <div>
                    <strong>
                      {t.type === "Earned" ? "+" : "−"}
                      {t.points.toLocaleString("en-IN")}
                    </strong>
                    <small>{t.date}</small>
                  </div>
                </div>
              ))}
            </section>
          ))
        ) : (
          <Empty />
        )}
      </main>
    </>
  );
}
function ProductList({ go, onCalculate }) {
  const [query, setQuery] = useState("");
  return (
    <>
      <Header
        title="Products"
        subtitle="Built for better spaces"
        back={go.back}
      >
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search products..."
        />
      </Header>
      <main className="content rounded-top">
        <div className="section-intro">
          <h2>A strong foundation</h2>
          <p>Explore our range of professional tile solutions.</p>
        </div>
        <div className="catalog-grid">
          {products
            .filter((p) =>
              `${p.name} ${p.desc}`.toLowerCase().includes(query.toLowerCase()),
            )
            .map((p) => (
              <article key={p.id}>
                <div className="catalog-image">
                  <img src={photo(p.id)} alt={p.name} />
                </div>
                <h2>{p.name}</h2>
                <p>{p.desc}</p>
                <small>{p.type}</small>
                <button
                  className="outline-button full"
                  onClick={() => onCalculate(p)}
                >
                  <Target size={16} /> Calculate
                </button>
              </article>
            ))}
        </div>
      </main>
    </>
  );
}
function Consumption({ go, project }) {
  return (
    <>
      <Header
        title="Adhesive consumption"
        subtitle={project?.name || "Evergreen Apartments"}
        back={go.back}
      />
      <main className="content rounded-top">
        <div className="consumption-total">
          <Package size={26} />
          <div>
            <strong>
              1,904 <span>bags</span>
            </strong>
            <p>Total adhesive consumed</p>
          </div>
        </div>
        <Chart kind="bar" title="Monthly consumption" data={[150, 240, 190, 330, 404, 590]} max={600} unit=" bags" />
        <div className="consumption-product">
          <img src={photo("k90")} alt="K90" />
          <div>
            <h2>K90</h2>
            <p>Superior Floor & Wall Tile Adhesive</p>
            <small>Last: 2d ago (30 Jan 2025)</small>
          </div>
        </div>
        <button
          className="primary-button full"
          onClick={() =>
            downloadText(
              "adhikar-consumption.csv",
              "Month,Bags\nOct,150\nNov,240\nDec,190\nJan,330\nFeb,404\nMar,590\n",
            )
          }
        >
          <Download size={16} /> Download report
        </button>
      </main>
    </>
  );
}
function SearchPage({ go, projects, onProject, openTour }) {
  const [query, setQuery] = useState("");
  return (
    <>
      <Header title="Search" back={go.back}>
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search projects, products, tours..."
          autoFocus
        />
      </Header>
      <main className="content rounded-top">
        {!query ? (
          <>
            <div className="section-intro">
              <h2>What are you looking for?</h2>
              <p>Jump to a screen or search projects, products and tours.</p>
            </div>
            <div className="search-shortcuts">
              {navigation.slice(1, 8).map(({ id, label, icon: I }) => (
                <button key={id} onClick={() => go(id)}>
                  <I size={20} />
                  <span>{label}</span>
                  <ChevronRight size={17} />
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            {projects
              .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
              .map((p) => (
                <button
                  className="search-result"
                  key={p.id}
                  onClick={() => onProject(p)}
                >
                  <img src={p.photo || photo(p.image)} alt="" />
                  <span>
                    <strong>{p.name}</strong>
                    <small>Project · {p.location}</small>
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))}
            {tours
              .filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
              .map((t) => (
                <button
                  className="search-result"
                  key={t.id}
                  onClick={() => openTour(t)}
                >
                  <img src={photo(t.image)} alt="" />
                  <span>
                    <strong>{t.name}</strong>
                    <small>Tour · {t.points.toLocaleString()} PTS</small>
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))}
            {products
              .filter((p) =>
                `${p.name} ${p.desc}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((p) => (
                <button
                  className="search-result"
                  key={p.id}
                  onClick={() => go("products")}
                >
                  <img src={photo(p.id)} alt="" />
                  <span>
                    <strong>{p.name}</strong>
                    <small>{p.desc}</small>
                  </span>
                  <ChevronRight size={17} />
                </button>
              ))}
            {!projects.some((p) =>
              p.name.toLowerCase().includes(query.toLowerCase()),
            ) &&
              !tours.some((t) =>
                t.name.toLowerCase().includes(query.toLowerCase()),
              ) &&
              !products.some((p) =>
                `${p.name} ${p.desc}`
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              ) && <Empty />}
          </>
        )}
      </main>
    </>
  );
}
function Alerts({ go, read, setRead }) {
  return (
    <>
      <Header
        title="Notifications"
        subtitle="Your latest updates"
        back={go.back}
        action={
          <IconButton
            icon={CheckCheck}
            label="Mark all as read"
            onClick={() => setRead(true)}
          />
        }
      />
      <main className="content rounded-top">
        <div className="month-label">
          <strong>Recent updates</strong>
          <span />
          {!read && <small>3 new</small>}
        </div>
        {[
          [
            Award,
            "You’re a Gold partner",
            "You can now redeem Gold tier rewards.",
            "2 hours ago",
            "rewards",
          ],
          [
            Coins,
            "500 points added",
            "Your latest product scan has been verified.",
            "Yesterday",
            "history",
          ],
          [
            Plane,
            "Your next adventure awaits",
            "Explore the Goa City Tour and more in Tours.",
            "2 days ago",
            "tours",
          ],
        ].map(([I, t, d, time, id]) => (
          <button
            className={`notification ${read ? "read" : ""}`}
            key={t}
            onClick={() => {
              setRead(true);
              go(id);
            }}
          >
            <span>
              <I size={23} />
            </span>
            <div>
              <h3>{t}</h3>
              <p>{d}</p>
              <small>{time}</small>
            </div>
            {!read && <i />}
          </button>
        ))}
      </main>
    </>
  );
}
function Scanner({ go, notify, earn }) {
  const [code, setCode] = useState(""),
    [error, setError] = useState("");
  return (
    <>
      <Header
        title="Scan QR"
        subtitle="Scan a product. Earn your points."
        back={go.back}
      />
      <main className="content rounded-top scanner-page">
        <div className="scanner-view">
          <div className="scanner-corners">
            <ScanLine size={86} weight="light" />
            <span />
          </div>
          <p>Product QR scanner</p>
          <small>Use the code printed on your product pack</small>
        </div>
        <div className="section-intro">
          <h2>Enter product code</h2>
          <p>
            Camera scanning requires a connected verification service. You can
            try the local demo below.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim().toUpperCase() !== "ADHIKAR500") {
              setError("Try ADHIKAR500 to test the points flow.");
              return;
            }
            setError("");
            earn(code.trim().toUpperCase());
          }}
        >
          <label className="field">
            <span>Product code</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. ADHIKAR500"
              autoCapitalize="characters"
              required
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button full" type="submit">
            Verify demo code
          </button>
        </form>
        <p className="calculation-note">
          Demo codes and points are stored only in this browser.
        </p>
      </main>
    </>
  );
}
function Leads({ go }) {
  const [query, setQuery] = useState(""),
    [tab, setTab] = useState("All");
  return (
    <>
      <Header
        title="Hot leads"
        subtitle="Your next opportunity starts here"
        back={go.back}
      >
        <SearchBox
          value={query}
          onChange={setQuery}
          placeholder="Search leads..."
        />
      </Header>
      <main className="content rounded-top">
        <Tabs
          items={["All", "New", "Contacted"]}
          value={tab}
          onChange={setTab}
        />
        {[
          ["Agarwal Builders", "Commercial · Pune", "New"],
          ["Skyline Residency", "Residential · Mumbai", "Contacted"],
          ["Greenfield Developers", "Residential · Chennai", "New"],
        ]
          .filter(
            (x) =>
              (tab === "All" || tab === x[2]) &&
              x[0].toLowerCase().includes(query.toLowerCase()),
          )
          .map(([n, l, s]) => (
            <article className="lead-card" key={n}>
              <div className="lead-avatar">
                <Building2 size={24} />
              </div>
              <div>
                <h3>{n}</h3>
                <p>{l}</p>
                <span className="lead-status">{s}</span>
              </div>
            </article>
          ))}
        <p className="calculation-note">
          Sample leads from your partner workspace.
        </p>
      </main>
    </>
  );
}
function Profile({ go, notify, name, setName }) {
  return (
    <>
      <Header title="My profile" back={go.back} />
      <main className="content rounded-top profile-page">
        <img src={photo("avatar")} alt="Atul Yadav" />
        <h2>{name}</h2>
        <span className="gold-tag">
          <Award size={14} /> Gold partner
        </span>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            notify("Profile updated on this device");
          }}
        >
          <label className="field">
            <span>Full name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Partner ID</span>
            <input value="ADH-2024-1048" readOnly />
          </label>
          <button className="primary-button full" type="submit">
            Save changes
          </button>
        </form>
        <div className="profile-stat">
          <ShieldCheck size={19} />
          <div>
            <strong>Your partner workspace</strong>
            <p>This demo saves changes on this device.</p>
          </div>
        </div>
      </main>
    </>
  );
}
function Sheet({ title, subtitle, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    ref.current?.focus();
    const fn = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const f = ref.current?.querySelectorAll(
          'button,input,select,textarea,[tabindex="0"]',
        );
        if (!f?.length) return;
        const first = f[0],
          last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", fn);
    return () => {
      document.removeEventListener("keydown", fn);
      prev?.focus();
    };
  }, []);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <section
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" />
        <div className="sheet-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <IconButton icon={X} label="Close dialog" onClick={onClose} />
        </div>
        {children}
      </section>
    </div>
  );
}
function UploadField({ value, onChange, label = "Upload project photo" }) {
  const file = useRef(null);
  return (
    <>
      <input
        ref={file}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          let f = e.target.files[0];
          if (f) {
            if (f.size > 8 * 1024 * 1024) {
              window.dispatchEvent(
                new CustomEvent("adhikar-toast", {
                  detail: "Choose an image smaller than 8 MB",
                }),
              );
              return;
            }
            const r = new FileReader();
            r.onload = () => {
              const img = new window.Image();
              img.onload = () => {
                const scale = Math.min(
                  1,
                  1200 / Math.max(img.width, img.height),
                );
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas
                  .getContext("2d")
                  .drawImage(img, 0, 0, canvas.width, canvas.height);
                onChange(canvas.toDataURL("image/jpeg", 0.78));
              };
              img.src = r.result;
            };
            r.readAsDataURL(f);
          }
        }}
      />
      <button
        type="button"
        className="upload-zone"
        onClick={() => file.current.click()}
      >
        {value ? (
          <img src={value} alt="Selected upload" />
        ) : (
          <>
            <span>
              <ImageIcon size={25} />
            </span>
            <strong>{label}</strong>
            <small>Tap to browse your gallery</small>
          </>
        )}
      </button>
      <div className="upload-sources">
        {[
          [Camera, "Camera"],
          [ImageIcon, "Gallery"],
          [File, "Files"],
        ].map(([I, l]) => (
          <button
            type="button"
            key={l}
            onClick={() => {
              if (l === "Camera")
                file.current.setAttribute("capture", "environment");
              else file.current.removeAttribute("capture");
              file.current.click();
            }}
          >
            <I size={20} />
            <span>{l}</span>
          </button>
        ))}
      </div>
    </>
  );
}
function ProjectForm({ close, onSave }) {
  const [step, setStep] = useState(1),
    [form, setForm] = useState({
      name: "",
      location: "",
      type: "Residential",
      status: "Completed",
      area: "",
      client: "",
      date: "",
      description: "",
      photo: "",
    });
  const change = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <Sheet
      title="Add new project"
      subtitle={`Step ${step} of 2`}
      onClose={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 1) setStep(2);
          else
            onSave({
              ...form,
              id: Date.now(),
              image: "evergreen",
              area: Number(form.area).toLocaleString(),
              date: form.date || "Dec 2026",
              points: 0,
            });
        }}
      >
        <div className="sheet-content">
          {step === 1 ? (
            <>
              <h3>Project photo</h3>
              <UploadField
                value={form.photo}
                onChange={(photo) => setForm({ ...form, photo })}
              />
              <label className="field">
                <span>
                  Project name <em>*</em>
                </span>
                <input
                  value={form.name}
                  onChange={change("name")}
                  placeholder="e.g. Skyline Residency Phase 3"
                  required
                />
              </label>
              <label className="field">
                <span>
                  Location <em>*</em>
                </span>
                <input
                  value={form.location}
                  onChange={change("location")}
                  placeholder="e.g. Kharadi, Pune"
                  required
                />
              </label>
            </>
          ) : (
            <>
              <h3>Project type</h3>
              <div className="option-grid">
                {[
                  "Residential",
                  "Commercial",
                  "Residential villa",
                  "Industrial",
                  "Institutional",
                  "Mixed use",
                ].map((x) => (
                  <button
                    type="button"
                    className={form.type === x ? "active" : ""}
                    key={x}
                    onClick={() => setForm({ ...form, type: x })}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <h3>Project status</h3>
              <div className="option-grid three">
                {["Completed", "Ongoing", "Upcoming"].map((x) => (
                  <button
                    type="button"
                    className={form.status === x ? "active" : ""}
                    key={x}
                    onClick={() => setForm({ ...form, status: x })}
                  >
                    {x}
                  </button>
                ))}
              </div>
              <label className="field">
                <span>
                  Built area (sq ft) <em>*</em>
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  value={form.area}
                  onChange={change("area")}
                  placeholder="e.g. 18,500"
                  required
                />
              </label>
              <label className="field">
                <span>Client name</span>
                <input
                  value={form.client}
                  onChange={change("client")}
                  placeholder="e.g. Agarwal Builders Pvt. Ltd."
                />
              </label>
              <label className="field">
                <span>Expected completion</span>
                <input
                  value={form.date}
                  onChange={change("date")}
                  placeholder="e.g. Dec 2026"
                />
              </label>
              <label className="field">
                <span>Project description</span>
                <textarea
                  value={form.description}
                  onChange={change("description")}
                  placeholder="Brief description about this project..."
                  rows="3"
                />
              </label>
            </>
          )}
        </div>
        <div className="sheet-footer">
          {step === 2 && (
            <button
              type="button"
              className="outline-button"
              onClick={() => setStep(1)}
            >
              Back
            </button>
          )}
          <button className="primary-button" type="submit">
            {step === 1 ? "Continue" : "Add project"}
            <ChevronRight size={17} />
          </button>
        </div>
      </form>
    </Sheet>
  );
}
function MemoryForm({ close, onSave }) {
  const [form, setForm] = useState({
    name: "",
    date: "",
    type: "Project",
    photo: "",
  });
  return (
    <Sheet
      title="Add memory"
      subtitle="Make a moment last a little longer"
      onClose={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...form,
            id: Date.now(),
            type: form.type === "Reward" ? "Tours" : "Events",
            date: form.date
              ? new Date(form.date + "T12:00:00").toLocaleDateString("en-IN", {
                  month: "short",
                  year: "numeric",
                })
              : "Dec 2026",
            image: "award",
          });
        }}
      >
        <div className="sheet-content">
          <h3>Add a photo</h3>
          <UploadField
            label="Upload a memory photo"
            value={form.photo}
            onChange={(photo) => setForm({ ...form, photo })}
          />
          <h3>Memory type</h3>
          <div className="option-grid">
            {["Project", "Team", "Award", "Reward", "Milestone"].map((t) => (
              <button
                type="button"
                key={t}
                className={form.type === t ? "active" : ""}
                onClick={() => setForm({ ...form, type: t })}
              >
                {t}
              </button>
            ))}
          </div>
          <label className="field">
            <span>
              Memory title <em>*</em>
            </span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. A milestone worth celebrating"
              required
            />
          </label>
          <label className="field">
            <span>Date</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </label>
        </div>
        <div className="sheet-footer">
          <button type="submit" className="primary-button">
            Save memory
            <Check size={17} />
          </button>
        </div>
      </form>
    </Sheet>
  );
}
function downloadText(name, body) {
  const blob = new Blob([body], {
    type: name.endsWith(".html")
      ? "text/html"
      : name.endsWith(".csv")
        ? "text/csv"
        : "text/plain",
  });
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function resourceDocument(r) {
  return `<!doctype html><html><meta charset="utf-8"><title>${r.title}</title><style>body{font:16px system-ui;max-width:720px;margin:60px auto;padding:24px;color:#232323}h1{color:#ee5a2c}.note{padding:20px;background:#fff2ed;border-radius:12px}</style><h2>adhikar</h2><h1>${r.title}</h1><p>${r.tag} · ${r.category}</p><p class="note">This is a resource preview created for the Adhikar application demo. An original downloadable document was not included in the supplied Figma file.</p><h3>Partner resource library</h3><p>For verified product specifications, application instructions, and current technical information, request the original ${r.title} from your Adhikar representative.</p></html>`;
}
export default function App() {
  const valid = [
    "home",
    "portfolio",
    "project",
    "marketing",
    "assets",
    "memories",
    "coverage",
    "products",
    "tours",
    "rewards",
    "tour",
    "history",
    "gallery",
    "consumption",
    "search",
    "alerts",
    "scan",
    "leads",
    "profile",
  ];
  const [page, setPage] = useState(() =>
      valid.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home",
    ),
    [fullscreen, setFullscreen] = useState(false),
    [profileName, setProfileName] = useStored("adhikar-profile", "Atul Yadav"),
    [projects, setProjects] = useStored("adhikar-projects", initialProjects),
    [memories, setMemories] = useStored("adhikar-memories", initialMemories),
    [points, setPoints] = useStored("adhikar-points", 45950),
    [redemptions, setRedemptions] = useStored("adhikar-redemptions", []),
    [transactions, setTransactions] = useStored("adhikar-transactions", []),
    [scanned, setScanned] = useStored("adhikar-scanned", []),
    [saved, setSavedRaw] = useStored("adhikar-saved-tours", []),
    [read, setRead] = useStored("adhikar-notifications-read", false),
    [selectedProject, setSelectedProject] = useState(initialProjects[0]),
    [selectedTour, setSelectedTour] = useState(tours[5]),
    [selectedProduct, setSelectedProduct] = useState(null),
    [modal, setModal] = useState(null),
    [lightbox, setLightbox] = useState(null),
    [toast, setToast] = useState(""),
    [scrolled, setScrolled] = useState(false);
  const setSaved = (v) => setSavedRaw(Array.isArray(v) ? v : []);
  const stack = useRef([]);
  const scroller = useRef(null),
    timer = useRef(null);
  const notify = (text) => {
    setToast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 3500);
  };
  function go(id) {
    if (id === "coverage") setSelectedProduct(null);
    if (id !== page) stack.current.push(page);
    setModal(null);
    setPage(id);
    location.hash = id;
    scroller.current?.scrollTo({ top: 0 });
  }
  go.back = () => {
    const prev = stack.current.pop() || "home";
    setModal(null);
    setPage(prev);
    location.hash = prev;
    scroller.current?.scrollTo({ top: 0 });
  };
  useEffect(() => {
    const fn = () => {
      let p = location.hash.slice(1);
      if (valid.includes(p)) {
        setPage(p);
        scroller.current?.scrollTo({ top: 0 });
      }
    };
    const storageError = () =>
      notify(
        "Device storage is full. Recent changes will last until this page closes.",
      );
    const toastEvent = (e) => notify(e.detail);
    window.addEventListener("adhikar-toast", toastEvent);
    window.addEventListener("adhikar-storage-error", storageError);
    window.addEventListener("hashchange", fn);
    return () => {
      window.removeEventListener("adhikar-toast", toastEvent);
      window.removeEventListener("adhikar-storage-error", storageError);
      window.removeEventListener("hashchange", fn);
      clearTimeout(timer.current);
    };
  }, []);
  const openTour = (t) => {
    setSelectedTour(t);
    go("tour");
  };
  const openProject = (p) => {
    setSelectedProject(p);
    go("project");
  };
  const earn = (code) => {
    if (scanned.includes(code)) {
      notify("This demo code has already been redeemed");
      return;
    }
    setScanned([...scanned, code]);
    setPoints(points + 500);
    setTransactions([
      {
        id: Date.now(),
        type: "Earned",
        points: 500,
        ref: "SCAN/" + code,
        date: "Just now",
      },
      ...transactions,
    ]);
    notify("500 demo points added to your balance");
    go("history");
  };
  const claim = (t) => setModal({ type: "claim", tour: t });
  const confirmClaim = (t) => {
    if (points < t.points) return;
    setPoints(points - t.points);
    setRedemptions([
      { name: t.name, date: new Date().toLocaleDateString("en-IN") },
      ...redemptions,
    ]);
    setTransactions([
      {
        id: Date.now(),
        type: "Redeemed",
        points: t.points,
        ref: "TOUR/" + t.id.toUpperCase(),
        date: "Just now",
      },
      ...transactions,
    ]);
    setModal({ type: "success", tour: t });
  };
  const active =
    page === "project"
      ? "portfolio"
      : ["tour", "rewards"].includes(page)
        ? "tours"
        : page === "gallery"
          ? "memories"
          : page;
  const title =
    navigation.find((x) => x.id === active)?.label ||
    {
      search: "Search",
      scan: "Scan QR",
      alerts: "Notifications",
      leads: "Hot leads",
      profile: "My profile",
      consumption: "Adhesive consumption",
    }[page] ||
    "Adhikar";
  const photoPage = ["project", "tour"].includes(page);
  useEffect(() => {
    setScrolled(false);
    const el = scroller.current;
    if (!el || !photoPage) return;
    const fn = () => setScrolled(el.scrollTop > 150);
    el.addEventListener("scroll", fn, { passive: true });
    return () => el.removeEventListener("scroll", fn);
  }, [page, photoPage]);
  const themeColor = lightbox
    ? "#000000"
    : modal
      ? "#8a3419"
      : ["project", "tour"].includes(page)
        ? "#1f1f1f"
        : "#fb7152";
  useEffect(() => {
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", themeColor);
    document.documentElement.style.backgroundColor = themeColor;
    document.body.style.backgroundColor = themeColor;
  }, [themeColor]);
  const bottomVisible = ["home", "search", "alerts", "history"].includes(page);
  let content;
  switch (page) {
    case "home":
      content = (
        <HomePage
          go={go}
          points={points}
          openTour={openTour}
          name={profileName}
        />
      );
      break;
    case "portfolio":
      content = (
        <Portfolio
          projects={projects}
          go={go}
          onAdd={() => setModal({ type: "project" })}
          onProject={openProject}
        />
      );
      break;
    case "project":
      content = (
        <ProjectPage
          key={selectedProject.id}
          project={selectedProject}
          go={go}
          openImage={setLightbox}
          notify={notify}
        />
      );
      break;
    case "marketing":
      content = <Marketing go={go} />;
      break;
    case "assets":
      content = <Assets go={go} />;
      break;
    case "memories":
    case "gallery":
      content = (
        <Memories
          key={page}
          go={go}
          memories={memories}
          onUpload={() => setModal({ type: "memory" })}
          openImage={setLightbox}
          gallery={page === "gallery"}
        />
      );
      break;
    case "coverage":
      content = (
        <Coverage
          key={selectedProduct?.id || "default"}
          go={go}
          initialProduct={selectedProduct}
        />
      );
      break;
    case "products":
      content = (
        <ProductList
          go={go}
          onCalculate={(p) => {
            go("coverage");
            setSelectedProduct(p);
          }}
        />
      );
      break;
    case "rewards":
    case "tours":
      content = (
        <Tours
          go={go}
          openTour={openTour}
          points={points}
          redemptions={redemptions}
          rewards={page === "rewards"}
        />
      );
      break;
    case "tour":
      content = (
        <TourDetail
          tour={selectedTour}
          go={go}
          claim={claim}
          points={points}
          saved={saved}
          setSaved={setSaved}
        />
      );
      break;
    case "history":
      content = (
        <PointsHistory go={go} transactions={transactions} points={points} />
      );
      break;
    case "consumption":
      content = <Consumption go={go} project={selectedProject} />;
      break;
    case "search":
      content = (
        <SearchPage
          go={go}
          projects={projects}
          onProject={openProject}
          openTour={openTour}
        />
      );
      break;
    case "alerts":
      content = <Alerts go={go} read={read} setRead={setRead} />;
      break;
    case "scan":
      content = <Scanner go={go} notify={notify} earn={earn} />;
      break;
    case "leads":
      content = <Leads go={go} />;
      break;
    case "profile":
      content = (
        <Profile
          go={go}
          notify={notify}
          name={profileName}
          setName={setProfileName}
        />
      );
      break;
    default:
      content = (
        <HomePage
          go={go}
          points={points}
          openTour={openTour}
          name={profileName}
        />
      );
  }
  return (
    <div className={`preview-workspace ${fullscreen ? "expanded" : ""}`}>
      <div
        className="safe-top"
        style={{
          background:
            photoPage && !scrolled && !modal && !lightbox
              ? "transparent"
              : photoPage && !modal && !lightbox
                ? "#1f1f1f"
                : themeColor,
        }}
      />
      <section className="preview-stage">
        <div className="device-stage">
          <div className="iphone">
            <div className="side-button silent" />
            <div className="side-button volume-up" />
            <div className="side-button volume-down" />
            <div className="side-button power" />
            <div
              className={`phone-screen ${bottomVisible ? "has-bottom-nav" : ""} ${["project", "tour"].includes(page) ? "photo-header" : ""}`}
            >
              <div className="status-bar">
                <span>9:41</span>
                <div className="dynamic-island">
                  <i />
                </div>
                <div>
                  <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor" aria-label="Cellular signal">
                    <rect x="0" y="8" width="3" height="4" rx="1" />
                    <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                    <rect x="10" y="3" width="3" height="9" rx="1" />
                    <rect x="15" y="0" width="3" height="12" rx="1" />
                  </svg>
                  <svg width="17" height="12" viewBox="0 0 17 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-label="Wi-Fi">
                    <path d="M1.4 4.1A10 10 0 0 1 15.6 4.1" />
                    <path d="M4.2 6.9A6.2 6.2 0 0 1 12.8 6.9" />
                    <circle cx="8.5" cy="9.9" r="1.2" fill="currentColor" stroke="none" />
                  </svg>
                  <svg width="27" height="13" viewBox="0 0 27 13" fill="none" aria-label="Battery">
                    <rect x="0.5" y="0.5" width="22" height="12" rx="3.8" stroke="currentColor" opacity="0.35" />
                    <rect x="2" y="2" width="19" height="9" rx="2.4" fill="currentColor" />
                    <path d="M24 4.5v4c.8-.3 1.5-1.1 1.5-2s-.7-1.7-1.5-2Z" fill="currentColor" opacity="0.4" />
                  </svg>
                </div>
              </div>
              <div className="app-scroll" key={page} ref={scroller}>
                {content}
              </div>
              {bottomVisible && (
                <nav className="bottom-nav" aria-label="App navigation">
                  {[
                    [Home, "Home", "home"],
                    [Search, "Search", "search"],
                    [QrCode, "Scan QR", "scan"],
                    [Bell, "Alerts", "alerts"],
                    [History, "History", "history"],
                  ].map(([I, l, id]) => (
                    <button
                      key={id}
                      className={`${page === id ? "active" : ""} ${id === "scan" ? "scan-button" : ""}`}
                      onClick={() => go(id)}
                      aria-current={page === id ? "page" : undefined}
                    >
                      <span>
                        <I
                          size={id === "scan" ? 26 : 24}
                          weight={page === id && id !== "scan" ? "fill" : "regular"}
                        />
                        {id === "alerts" && !read && <i />}
                      </span>
                      <small>{l}</small>
                    </button>
                  ))}
                </nav>
              )}
              <div className="home-indicator" />
              {modal?.type === "project" && (
                <ProjectForm
                  close={() => setModal(null)}
                  onSave={(p) => {
                    setProjects([p, ...projects]);
                    setModal(null);
                    notify("Project added to your portfolio");
                  }}
                />
              )}
              {modal?.type === "memory" && (
                <MemoryForm
                  close={() => setModal(null)}
                  onSave={(m) => {
                    setMemories([m, ...memories]);
                    setModal(null);
                    notify("Memory saved to your gallery");
                  }}
                />
              )}
              {modal?.type === "claim" && (
                <Sheet
                  title="Make it your next milestone"
                  onClose={() => setModal(null)}
                >
                  <div className="claim-content">
                    <img src={photo(modal.tour.image)} alt={modal.tour.name} />
                    <h2>{modal.tour.name}</h2>
                    <p>
                      {modal.tour.points.toLocaleString()} points will be
                      deducted from your balance.
                    </p>
                    <div className="claim-summary">
                      <span>Balance after claim</span>
                      <strong>
                        {(points - modal.tour.points).toLocaleString()} PTS
                      </strong>
                    </div>
                    <p className="calculation-note">
                      This demo saves your reward locally. No travel booking or
                      payment is made.
                    </p>
                    <button
                      className="primary-button full"
                      onClick={() => confirmClaim(modal.tour)}
                    >
                      Confirm claim <Check size={17} />
                    </button>
                  </div>
                </Sheet>
              )}
              {modal?.type === "success" && (
                <Sheet
                  title="Your next adventure is saved"
                  onClose={() => setModal(null)}
                >
                  <div className="reward-success">
                    <span>
                      <Gift size={40} />
                    </span>
                    <h2>A well-earned reward.</h2>
                    <p>
                      {modal.tour.name} has been added to your claimed rewards.
                    </p>
                    <button
                      className="primary-button full"
                      onClick={() => go("rewards")}
                    >
                      View my rewards
                    </button>
                  </div>
                </Sheet>
              )}
              {lightbox && (
                <div
                  className="lightbox"
                  role="dialog"
                  aria-modal="true"
                  aria-label={lightbox.title}
                >
                  <div>
                    <IconButton
                      icon={X}
                      label="Close photo"
                      onClick={() => setLightbox(null)}
                    />
                  </div>
                  <img src={lightbox.image} alt={lightbox.title} />
                  <h2>{lightbox.title}</h2>
                  <p>{lightbox.date}</p>
                  <button
                    className="outline-button"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = lightbox.image;
                      a.download = lightbox.title + ".webp";
                      a.click();
                    }}
                  >
                    <Download size={16} /> Download photo
                  </button>
                </div>
              )}
              {toast && (
                <div className="toast" role="status">
                  <CheckCircle2 size={18} />
                  <span>{toast}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
