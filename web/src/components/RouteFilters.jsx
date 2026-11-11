import {
  GRADE_SCALES_BY_TYPE,
  ROUTE_TYPE_LABELS,
  ROUTE_TYPES,
  SORT_OPTIONS,
} from "../constants/routes.js";

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-xs font-medium uppercase tracking-wide text-alpine-400">
        {label}
      </label>
      <div className="mt-1">{children}</div>
    </div>
  );
}

const inputClass =
  "w-full rounded-md border border-alpine-200 px-2 py-1.5 text-sm focus:border-alpine-500 focus:outline-none";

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
      <span className="text-alpine-300">–</span>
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
      <span className="text-alpine-300">–</span>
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
      className="space-y-5 rounded-lg border border-alpine-100 bg-white p-4 shadow-sm"
    >
      <Field label="Iskanje">
        <input
          type="text"
          value={filters.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder="ime poti ali gore"
          className={inputClass}
        />
      </Field>

      <Field label="Vrsta smeri">
        <div className="space-y-1">
          {ROUTE_TYPES.map((type) => (
            <label key={type} className="flex items-center gap-2 text-sm text-alpine-700">
              <input
                type="checkbox"
                checked={filters.route_types.includes(type)}
                onChange={() => toggleRouteType(type)}
                className="rounded border-alpine-300"
              />
              {ROUTE_TYPE_LABELS[type]}
            </label>
          ))}
        </div>
      </Field>

      <Field label="Gorska skupina">
        <input
          type="text"
          value={filters.mountain_group}
          onChange={(e) => set("mountain_group", e.target.value)}
          placeholder="npr. Kamniško-Savinjske Alpe"
          className={inputClass}
        />
      </Field>

      <Field label="Zimska oprema">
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

      <Field label="Višinska razlika smeri [m]">
        <RangeInputs
          fromValue={filters.gain_from}
          toValue={filters.gain_to}
          onFromChange={(v) => set("gain_from", v)}
          onToChange={(v) => set("gain_to", v)}
        />
      </Field>

      <Field label="Čas smeri [min]">
        <RangeInputs
          fromValue={filters.time_from}
          toValue={filters.time_to}
          onFromChange={(v) => set("time_from", v)}
          onToChange={(v) => set("time_to", v)}
        />
      </Field>

      <Field label="Višinska razlika dostopa [m]">
        <RangeInputs
          fromValue={filters.approach_gain_from}
          toValue={filters.approach_gain_to}
          onFromChange={(v) => set("approach_gain_from", v)}
          onToChange={(v) => set("approach_gain_to", v)}
        />
      </Field>

      <Field label="Čas dostopa [min]">
        <RangeInputs
          fromValue={filters.approach_time_from}
          toValue={filters.approach_time_to}
          onFromChange={(v) => set("approach_time_from", v)}
          onToChange={(v) => set("approach_time_to", v)}
        />
      </Field>

      <Field label="Dolžina dostopa [km]">
        <RangeInputs
          fromValue={filters.approach_length_from}
          toValue={filters.approach_length_to}
          onFromChange={(v) => set("approach_length_from", v)}
          onToChange={(v) => set("approach_length_to", v)}
          step="0.1"
        />
      </Field>

      {Object.entries(GRADE_SCALES_BY_TYPE).map(([type, { scale, label, fromKey, toKey }]) => (
        <Field key={type} label={label}>
          <GradeRangeSelect
            scale={scale}
            fromValue={filters[fromKey]}
            toValue={filters[toKey]}
            onFromChange={(v) => set(fromKey, v)}
            onToChange={(v) => set(toKey, v)}
          />
        </Field>
      ))}

      <Field label="Povprečni naklon [°] (turno smučanje)">
        <RangeInputs
          fromValue={filters.avg_slope_from}
          toValue={filters.avg_slope_to}
          onFromChange={(v) => set("avg_slope_from", v)}
          onToChange={(v) => set("avg_slope_to", v)}
        />
      </Field>

      <Field label="Maksimalni naklon [°] (turno smučanje)">
        <RangeInputs
          fromValue={filters.max_slope_from}
          toValue={filters.max_slope_to}
          onFromChange={(v) => set("max_slope_from", v)}
          onToChange={(v) => set("max_slope_to", v)}
        />
      </Field>

      <Field label="Razvrsti po">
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
        <button
          type="submit"
          className="flex-1 rounded-md bg-alpine-700 px-4 py-2 text-sm font-medium text-white hover:bg-alpine-600"
        >
          Uporabi filtre
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-md border border-alpine-200 px-4 py-2 text-sm font-medium text-alpine-600 hover:bg-alpine-50"
        >
          Počisti
        </button>
      </div>
    </form>
  );
}
