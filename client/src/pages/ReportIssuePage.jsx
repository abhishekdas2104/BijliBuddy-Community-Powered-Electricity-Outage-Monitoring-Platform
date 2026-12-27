import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  ShieldAlert,
  Upload,
  Wrench,
  Zap
} from 'lucide-react';
import AppLayout from '../components/AppLayout';
import OutageMap from '../components/OutageMap';
import { useAuth } from '../context/AuthContext';
import api, {
  ISSUE_CATEGORIES,
  LUDHIANA_LOCALITIES,
  getErrorMessage
} from '../services/api';

const CATEGORY_META = {
  'Complete power outage': {
    icon: Zap,
    tone: 'bg-red-soft text-restrained-red border-restrained-red/20',
    desc: 'Total loss of electricity supply across home or street.'
  },
  'Voltage fluctuation': {
    icon: Activity,
    tone: 'bg-amber-soft text-muted-amber border-muted-amber/20',
    desc: 'Dimming lights, low voltage, or sudden power surges.'
  },
  'Transformer problem': {
    icon: Cpu,
    tone: 'bg-amber-soft text-muted-amber border-muted-amber/20',
    desc: 'Sparking, oil leak, loud humming, or tripped pole fuse.'
  },
  'Fallen electricity wire': {
    icon: AlertTriangle,
    tone: 'bg-red-soft text-restrained-red border-restrained-red/20',
    desc: 'Snapped or sagging overhead conductor on road or trees.'
  },
  'Electrical hazard': {
    icon: ShieldAlert,
    tone: 'bg-red-soft text-restrained-red border-restrained-red/20',
    desc: 'Exposed junction box, arcing utility pole, or shock risk.'
  },
  'Other electricity-related problem': {
    icon: Wrench,
    tone: 'bg-brand-blue-tint text-brand-blue border-brand-blue/20',
    desc: 'Local feeder drop, phase fault, or street circuit issue.'
  }
};

export default function ReportIssuePage() {
  const { user, refreshNotifications } = useAuth();
  const defaultLoc =
    LUDHIANA_LOCALITIES.find((l) => l.name === user?.locality) || LUDHIANA_LOCALITIES[0];

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState(ISSUE_CATEGORIES[0]);
  const [city, setCity] = useState(user?.city || 'Ludhiana');
  const [locality, setLocality] = useState(defaultLoc.name);
  const [address, setAddress] = useState('');
  const [coordinates, setCoordinates] = useState({ lat: defaultLoc.lat, lng: defaultLoc.lng });
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [nearbyIncidents, setNearbyIncidents] = useState([]);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    async function loadNearby() {
      try {
        const res = await api.get('/incidents', { params: { status: 'active' } });
        setNearbyIncidents(res.data.incidents || []);
      } catch (err) {
        // Non-blocking helper preview
      }
    }
    loadNearby();
  }, []);

  function handleLocalityChange(newLocality) {
    setLocality(newLocality);
    const match = LUDHIANA_LOCALITIES.find((l) => l.name === newLocality);
    if (match) {
      setCoordinates({ lat: match.lat, lng: match.lng });
    }
  }

  function handlePhotoChange(event) {
    setError('');
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Only JPG, JPEG, PNG, or WEBP images are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5 MB.');
      return;
    }

    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPhotoPreview(e.target?.result || '');
    reader.readAsDataURL(file);
  }

  function goToStep3() {
    setError('');
    if (!city.trim() || !locality.trim() || !address.trim()) {
      setError('Please enter city, locality, and an address or landmark.');
      return;
    }
    setStep(3);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (description.trim().length < 10) {
      setError('Please provide at least 10 characters describing the issue.');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('category', category);
      formData.append('city', city.trim());
      formData.append('locality', locality.trim());
      formData.append('address', address.trim());
      formData.append('description', description.trim());
      formData.append('lat', String(coordinates.lat));
      formData.append('lng', String(coordinates.lng));
      if (photoFile) {
        formData.append('photo', photoFile);
      }

      const res = await api.post('/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setResult(res.data);
      await refreshNotifications();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to submit your report.'));
    } finally {
      setSubmitting(false);
    }
  }

  const isHazard =
    category === 'Fallen electricity wire' || category === 'Electrical hazard';

  const matchingCluster = nearbyIncidents.find(
    (inc) => inc.locality === locality && inc.category === category
  );

  return (
    <AppLayout pageTitle="Report an Electricity Issue">
      <div className="p-4 sm:p-6 lg:p-8 max-w-6xl space-y-6 animate-reveal">
        {/* Header & Multi-Step Indicator */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-enterprise-border">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-brand-blue">
              Community Issue Intake
            </span>
            <h1 className="text-2xl font-semibold text-brand-navy mt-0.5">
              Report an Electricity Issue
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              Nearby reports of the same issue in your locality are grouped automatically into one
              shared incident.
            </p>
          </div>

          {!result && (
            <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
              {[
                { num: 1, label: 'Category' },
                { num: 2, label: 'Location' },
                { num: 3, label: 'Details & Photo' }
              ].map((s, idx) => (
                <div key={s.num} className="flex items-center gap-2 shrink-0">
                  {idx > 0 && <span className="w-4 h-px bg-enterprise-border-strong" />}
                  <button
                    type="button"
                    onClick={() => {
                      if (s.num < step) setStep(s.num);
                    }}
                    className={`px-3 py-1.5 rounded-md border font-medium whitespace-nowrap transition-colors ${
                      step === s.num
                        ? 'bg-brand-navy border-brand-navy text-white shadow-subtle'
                        : step > s.num
                          ? 'bg-success-soft border-forest-success/30 text-forest-success'
                          : 'bg-surface-main border-enterprise-border text-ink-secondary'
                    }`}
                  >
                    <span className="font-mono mr-1">0{s.num}</span>
                    {s.label}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Safety Warning for Electrical Hazards */}
        {isHazard && (
          <div className="bg-red-soft border border-restrained-red/30 rounded-lg p-4 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-restrained-red shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-semibold text-restrained-red">
                Safety Warning: Potential High-Voltage Hazard
              </div>
              <p className="text-ink-secondary leading-relaxed">
                Do not approach exposed wires, fallen conductors, or damaged electrical equipment.
                Keep at least <strong className="text-ink-primary">10 metres</strong> away and
                contact Emergency <strong className="text-ink-primary">112</strong> or your
                electricity authority helpline <strong className="text-ink-primary">1912</strong>{' '}
                immediately.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-md bg-red-soft border border-restrained-red/25 text-xs text-restrained-red">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 surface-card p-6">
            {result ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3.5 p-4 rounded-lg bg-success-soft border border-forest-success/25">
                  <CheckCircle2 className="w-5 h-5 text-forest-success shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-medium text-forest-success">
                      {result.groupedIntoExisting
                        ? 'Grouped into existing active incident'
                        : 'New community incident created'}
                    </span>
                    <h2 className="text-base font-semibold text-brand-navy">
                      Report Reference:{' '}
                      <span className="font-mono text-brand-blue">{result.report?.reportId}</span>
                    </h2>
                    <p className="text-xs text-ink-secondary">{result.message}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg bg-surface-warm border border-enterprise-border">
                    <span className="text-ink-secondary block">Associated Incident</span>
                    <span className="font-mono font-semibold text-brand-blue mt-1 block">
                      {result.incident?.incidentId}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface-warm border border-enterprise-border">
                    <span className="text-ink-secondary block">Category</span>
                    <span className="font-semibold text-ink-primary mt-1 block">
                      {result.incident?.category}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface-warm border border-enterprise-border">
                    <span className="text-ink-secondary block">Locality</span>
                    <span className="font-semibold text-ink-primary mt-1 block">
                      {result.incident?.locality}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to={`/incidents/${result.incident?._id}`}
                    className="px-4 py-2.5 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors"
                  >
                    View Incident Details
                  </Link>
                  <Link
                    to="/my-reports"
                    className="px-4 py-2.5 rounded-md border border-enterprise-border bg-surface-main text-ink-primary text-xs font-medium hover:bg-surface-warm transition-colors"
                  >
                    Go to My Reports
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-base font-semibold text-brand-navy">
                        1. Select issue category
                      </h2>
                      <p className="text-xs text-ink-secondary mt-0.5">
                        Choose the option that best matches the problem you observed.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ISSUE_CATEGORIES.map((item) => {
                        const selected = category === item;
                        const meta = CATEGORY_META[item] || CATEGORY_META['Other electricity-related problem'];
                        const Icon = meta.icon;
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setCategory(item)}
                            className={`text-left p-4 rounded-lg border transition-all duration-150 flex items-start gap-3 ${
                              selected
                                ? 'border-brand-navy bg-brand-blue-tint shadow-subtle'
                                : 'border-enterprise-border bg-surface-main hover:border-enterprise-border-strong hover:bg-surface-warm'
                            }`}
                          >
                            <span
                              className={`w-9 h-9 rounded-md border flex items-center justify-center shrink-0 ${meta.tone}`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <div>
                              <div className="text-xs font-semibold text-brand-navy">{item}</div>
                              <div className="text-[11px] text-ink-secondary mt-1 leading-relaxed">
                                {meta.desc}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="pt-4 border-t border-enterprise-border flex justify-end">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors"
                      >
                        <span>Continue to Location</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-brand-navy">
                          2. Location &amp; Map Coordinates
                        </h2>
                        <p className="text-xs text-ink-secondary mt-0.5">
                          Select your locality and click on the map to place the exact pin.
                        </p>
                      </div>
                      <span className="font-mono text-xs px-2.5 py-1 rounded bg-brand-blue-tint text-brand-blue">
                        {coordinates.lat}, {coordinates.lng}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="report-city"
                          className="block text-xs font-medium text-ink-secondary mb-1.5"
                        >
                          City
                        </label>
                        <input
                          id="report-city"
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-xs focus:outline-none focus:border-brand-blue"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="report-locality"
                          className="block text-xs font-medium text-ink-secondary mb-1.5"
                        >
                          Locality
                        </label>
                        <select
                          id="report-locality"
                          value={locality}
                          onChange={(e) => handleLocalityChange(e.target.value)}
                          className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-xs bg-surface-main focus:outline-none focus:border-brand-blue"
                        >
                          {LUDHIANA_LOCALITIES.map((loc) => (
                            <option key={loc.name} value={loc.name}>
                              {loc.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="report-address"
                        className="block text-xs font-medium text-ink-secondary mb-1.5"
                      >
                        Address or nearby landmark *
                      </label>
                      <input
                        id="report-address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="e.g. Block C, Near Gol Market, Pole #14"
                        className="w-full px-3.5 py-2 rounded-md border border-enterprise-border text-xs focus:outline-none focus:border-brand-blue"
                      />
                    </div>

                    <div>
                      <div className="text-xs text-ink-secondary mb-1.5">
                        Click anywhere on the map to adjust location coordinates:
                      </div>
                      <OutageMap
                        pickerMode
                        center={[coordinates.lat, coordinates.lng]}
                        zoom={14}
                        pickedLocation={coordinates}
                        onPickLocation={(pos) => setCoordinates(pos)}
                        heightClass="h-64"
                      />
                    </div>

                    <div className="pt-4 border-t border-enterprise-border flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-enterprise-border text-xs font-medium text-ink-primary hover:bg-surface-warm"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        onClick={goToStep3}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors"
                      >
                        <span>Continue to Details</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <div>
                      <h2 className="text-base font-semibold text-brand-navy">
                        3. Description &amp; Photograph Upload
                      </h2>
                      <p className="text-xs text-ink-secondary mt-0.5">
                        Describe the situation clearly and optionally attach a site photograph.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="report-description"
                        className="block text-xs font-medium text-ink-secondary mb-1.5"
                      >
                        Issue description *
                      </label>
                      <textarea
                        id="report-description"
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe when the outage started, affected streets, or visible transformer/wire issues..."
                        className="w-full px-3.5 py-2.5 rounded-md border border-enterprise-border text-xs focus:outline-none focus:border-brand-blue"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                      <div className="p-5 rounded-lg border border-dashed border-enterprise-border-strong bg-surface-warm space-y-2.5">
                        <div className="text-xs font-semibold text-brand-navy">
                          Upload site photograph (optional)
                        </div>
                        <p className="text-[11px] text-ink-secondary">
                          JPG, PNG, or WEBP up to 5 MB.
                        </p>
                        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-surface-main border border-enterprise-border text-xs font-medium text-brand-navy cursor-pointer hover:border-brand-navy transition-colors">
                          <Upload className="w-3.5 h-3.5 text-brand-blue" />
                          <span>Choose Image</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            onChange={handlePhotoChange}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      {photoPreview ? (
                        <div className="p-3 rounded-lg border border-enterprise-border bg-surface-warm flex items-center gap-3">
                          <img
                            src={photoPreview}
                            alt="Selected upload preview"
                            className="w-24 h-18 object-cover rounded border border-enterprise-border shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="font-mono text-xs text-forest-success block truncate">
                              {photoFile?.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setPhotoFile(null);
                                setPhotoPreview('');
                              }}
                              className="text-[11px] text-restrained-red hover:underline mt-1"
                            >
                              Remove image
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-5 rounded-lg border border-enterprise-border bg-surface-warm text-xs text-ink-secondary leading-relaxed">
                          No image selected. Adding a clear photo helps field teams identify
                          transformer or pole faults faster.
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t border-enterprise-border flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-enterprise-border text-xs font-medium text-ink-primary hover:bg-surface-warm"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back</span>
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-5 py-2.5 rounded-md bg-brand-navy text-white text-xs font-medium hover:bg-brand-blue transition-colors disabled:opacity-60"
                      >
                        {submitting ? 'Submitting report...' : 'Submit Outage Report'}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Right Context Panel */}
          <aside className="xl:col-span-4 space-y-4">
            {matchingCluster && (
              <div className="rounded-lg bg-amber-soft border border-muted-amber/30 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-amber">
                    Matching active incident found
                  </span>
                  <span className="font-mono text-xs text-ink-primary">
                    {matchingCluster.confirmations?.length || 0} confirms
                  </span>
                </div>
                <div className="text-xs font-semibold text-brand-navy">
                  {matchingCluster.incidentId} • {matchingCluster.title}
                </div>
                <p className="text-[11px] text-ink-secondary leading-relaxed">
                  You can confirm this existing incident directly instead of submitting a separate
                  report, or continue submitting to add your details.
                </p>
                <Link
                  to={`/incidents/${matchingCluster._id}`}
                  className="inline-block px-3 py-1.5 rounded-md bg-surface-main border border-enterprise-border text-xs font-medium text-brand-navy hover:border-brand-navy"
                >
                  Open {matchingCluster.incidentId} →
                </Link>
              </div>
            )}

            <div className="surface-card overflow-hidden">
              <img
                src="/images/substation-feeder.jpg"
                alt="Electrical distribution equipment"
                className="w-full h-36 object-cover"
              />
              <div className="p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-brand-navy">
                  <AlertTriangle className="w-4 h-4 text-muted-amber" />
                  <span>Reporting Guidelines</span>
                </div>
                <ul className="text-xs text-ink-secondary space-y-1.5 list-disc pl-4 leading-relaxed">
                  <li>Include a clear street or pole landmark for faster identification.</li>
                  <li>Never approach fallen wires or sparking transformers to take a photo.</li>
                  <li>Your report groups automatically if neighbours logged the same issue.</li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
