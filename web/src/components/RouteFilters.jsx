import {
  ArrowUpDown,
  ArrowUpRight,
  Clock,
  Gauge,
  MapPin,
  Mountain,
  Ruler,
  Search,
  Snowflake,
  TrendingUp,
} from "lucide-react";

import {
  GRADE_SCALES_BY_TYPE,
  ROUTE_TYPE_LABELS,
  ROUTE_TYPES,
  SORT_OPTIONS,
} from "../constants/routes.js";
import Button from "./ui/Button.jsx";

function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink/60">
        {Icon && <Icon size={14} strokeWidth={1.75} />}
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-ink/15 bg-white px-2.5 py-2 text-sm text-ink transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20";

function RangeInputs({ fromValue, toValue, onFromChange, onToChange, type = "number", step }) {
  return (
    <div className="flex items-center gap-2">
      <input
        type={type}
        step={step}
        value={fromValue}
        onChange={(e) => onFromChange(e.target.value)}
        placeholder="od"
        className={inputClass}
      />
      <span className="text-ink/30">–</span>
      <input
        type={type}
        step={step}
        value={toValue}
        onChange={(e) => onToChange(e.target.value)}
        placeholder="do"
        className={inputClass}
      />
    </div>
  );
}

function GradeRangeSelect({ scale, fromValue, toValue, onFromChange, onToChange }) {
  return (
    <div className="flex items-center gap-2">
      <select value={fromValue} onChange={(e) => onFromChange(e.target.value)} className={inputClass}>
        <option value="">od</option>
        {scale.map((grade) => (
          <option key={grade} value={grade}>
            {grade}
          </option>
        ))}
      </select>
      <span className="text-ink/30">–</span>
      <select value={toValue} onChange={(e) => onToChange(e.target.value)} className={inputClass}>
        <option value="">do</option>
        {scale.map((grade) => (
          <option key={grade} value={grade}>
            {grade}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function RouteFilters({ filters, onChange, onSubmit, onReset }) {
  function set(key, value) {
    onChange({ ...filters, [key]: value });
  }

  function toggleRouteType(type) {
    const current = filters.route_types;
    const next = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    set("route_types", next);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-5 rounded-2xl border border-white/60 bg-white/85 p-5 shadow-glass backdrop-blur-md"
    >
      <Field label="Išči poti" icon={Search}>
        <input
          type="text"
          value={filters.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder="ime poti ali gore"
          className={inputClass}
        />
      </Field>

      <Field label="Vrsta smeri" icon={Mountain}>
        <div className="space-y-1.5">
          {ROUTE_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2 text-sm text-ink/80">
              <input
                type="checkbox"
                checked={filters.route_types.includes(type)}
                onChange={() => toggleRouteType(type)}
                className="rounded border-ink/20 accent-accent"
              />
              {ROUTE_TYPE_LABELS[type]}
            </label>
          ))}
        </div>
      </Field>

      <Field label="Gorska skupina" icon={MapPin}>
        <input
          type="text"
          value={filters.mountain_group}
          onChange={(e) => set("mountain_group", e.target.value)}
          placeholder="npr. Kamniško-Savinjske Alpe"
          className={inputClass}
        />
      </Field>

      <Field label="Zimska oprema" icon={Snowflake}>
        <select
          value={filters.requires_winter_gear}
          onChange={(e) => set("requires_winter_gear", e.target.value)}
          className={inputClass}
        >
          <option value="">Ni pomembno</option>
          <option value="true">Zahtevana</option>
          <option value="false">Ni zahtevana</option>
        </select>
      </Field>

      <Field label="Višinska razlika smeri [m]" icon={TrendingUp}>
        <RangeInputs
          fromValue={filters.gain_from}
          toValue={filters.gain_to}
          onFromChange={(v) => set("gain_from", v)}
          onToChange={(v) => set("gain_to", v)}
        />
      </Field>

      <Field label="Čas smeri [min]" icon={Clock}>
        <RangeInputs
          fromValue={filters.time_from}
          toValue={filters.time_to}
          onFromChange={(v) => set("time_from", v)}
          onToChange={(v) => set("time_to", v)}
        />
      </Field>

      <Field label="Višinska razlika dostopa [m]" icon={TrendingUp}>
        <RangeInputs
          fromValue={filters.approach_gain_from}
          toValue={filters.approach_gain_to}
          onFromChange={(v) => set("approach_gain_from", v)}
          onToChange={(v) => set("approach_gain_to", v)}
        />
      </Field>

      <Field label="Čas dostopa [min]" icon={Clock}>
        <RangeInputs
          fromValue={filters.approach_time_from}
          toValue={filters.approach_time_to}
          onFromChange={(v) => set("approach_time_from", v)}
          onToChange={(v) => set("approach_time_to", v)}
        />
      </Field>

      <Field label="Dolžina dostopa [km]" icon={Ruler}>
        <RangeInputs
          fromValue={filters.approach_length_from}
          toValue={filters.approach_length_to}
          onFromChange={(v) => set("approach_length_from", v)}
          onToChange={(v) => set("approach_length_to", v)}
          step="0.1"
        />
      </Field>

      {Object.entries(GRADE_SCALES_BY_TYPE).map(([type, { scale, label, fromKey, toKey }]) => (
        <Field key={type} label={label} icon={Gauge}>
          <GradeRangeSelect
            scale={scale}
            fromValue={filters[fromKey]}
            toValue={filters[toKey]}
            onFromChange={(v) => set(fromKey, v)}
            onToChange={(v) => set(toKey, v)}
          />
        </Field>
      ))}

      <Field label="Povprečni naklon [°] (turno smučanje)" icon={ArrowUpRight}>
        <RangeInputs
          fromValue={filters.avg_slope_from}
          toValue={filters.avg_slope_to}
          onFromChange={(v) => set("avg_slope_from", v)}
          onToChange={(v) => set("avg_slope_to", v)}
        />
      </Field>

      <Field label="Maksimalni naklon [°] (turno smučanje)" icon={ArrowUpRight}>
        <RangeInputs
          fromValue={filters.max_slope_from}
          toValue={filters.max_slope_to}
          onFromChange={(v) => set("max_slope_from", v)}
          onToChange={(v) => set("max_slope_to", v)}
        />
      </Field>

      <Field label="Razvrsti po" icon={ArrowUpDown}>
        <div className="flex items-center gap-2">
          <select
            value={filters.sort_by}
            onChange={(e) => set("sort_by", e.target.value)}
            className={inputClass}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            value={filters.order}
            onChange={(e) => set("order", e.target.value)}
            className={inputClass}
          >
            <option value="asc">Naraščajoče</option>
            <option value="desc">Padajoče</option>
          </select>
        </div>
      </Field>

      <div className="flex gap-2 pt-2">
        <Button type="submit" variant="dark" className="flex-1">
          Išči poti
        </Button>
        <Button type="button" variant="secondary" onClick={onReset}>
          Počisti
        </Button>
      </div>
    </form>
  );
}
