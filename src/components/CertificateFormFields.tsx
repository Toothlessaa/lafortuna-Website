import { useState } from 'react';
import type { CertificateField, CertificateFormData } from '../types';
import AddressAutocomplete from './AddressAutocomplete';
import { fetchNameSuggestions } from '../lib/nameSuggestions';
import NamePicker from './NamePicker';

type Props = {
  fields: CertificateField[];
  formData: CertificateFormData;
  onChange: (data: CertificateFormData) => void;
  errors: Record<string, string>;
};

export default function CertificateFormFields({ fields, formData, onChange, errors }: Props) {
  const [activities, setActivities] = useState<string[]>(() => {
    const existing = (formData.business_activities as string) || '';
    return existing ? existing.split('\n').filter(Boolean) : [''];
  });

  function handleChange(name: string, value: string) {
    onChange({ ...formData, [name]: value });
  }

  function handleBatchChange(updates: Record<string, string>) {
    onChange({ ...formData, ...updates });
  }

  function addActivity() {
    setActivities([...activities, '']);
  }

  function removeActivity(index: number) {
    const updated = activities.filter((_, i) => i !== index);
    setActivities(updated.length ? updated : ['']);
    const value = updated.filter(Boolean).join('\n');
    onChange({ ...formData, business_activities: value });
  }

  function updateActivity(index: number, value: string) {
    const updated = activities.map((a, i) => (i === index ? value : a));
    setActivities(updated);
    const joined = updated.filter(Boolean).join('\n');
    onChange({ ...formData, business_activities: joined });
  }

  function renderInput(field: CertificateField) {
    const value = (formData[field.name] as string) || '';
    const hasError = Boolean(errors[field.name]);

    const baseClass = `w-full rounded-lg border px-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 ${
      hasError ? 'border-red-400 bg-red-50' : 'border-slate-300 bg-white'
    }`;

    if (field.type === 'date') {
      return (
        <div className="flex items-center gap-2">
          <input
            type="date"
            className={`${baseClass} min-w-[200px] cursor-pointer`}
            value={value}
            onChange={(e) => handleChange(field.name, e.target.value)}
            placeholder={field.placeholder}
          />
          {field.name === 'ctc_issue_date' && (
            <button
              type="button"
              onClick={() => handleChange(field.name, new Date().toISOString().split('T')[0])}
              className="flex-shrink-0 rounded-lg border border-emerald-300 px-3 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
            >
              Today
            </button>
          )}
        </div>
      );
    }

    if (field.name === 'business_activities') {
      return (
        <div className="space-y-2">
          {activities.map((activity, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="text"
                value={activity}
                onChange={(e) => updateActivity(i, e.target.value)}
                placeholder={`Activity ${i + 1}`}
                className={baseClass}
              />
              {activities.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeActivity(i)}
                  className="flex-shrink-0 rounded-lg border border-red-200 px-3 text-sm font-bold text-red-600 hover:bg-red-50"
                >
                  Remove
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addActivity}
            className="text-sm font-bold text-emerald-700 hover:text-emerald-800"
          >
            + Add Activity
          </button>
        </div>
      );
    }

    if (field.name === 'requestor_address') {
      return (
        <AddressAutocomplete
          value={value}
          onChange={(v) => handleChange(field.name, v)}
          placeholder={field.placeholder}
          error={hasError ? errors[field.name] : undefined}
          className={baseClass}
        />
      );
    }

    if (field.name === 'requestor_name') {
      return (
        <AddressAutocomplete
          value={value}
          onChange={(v) => handleChange(field.name, v)}
          placeholder={field.placeholder}
          error={hasError ? errors[field.name] : undefined}
          className={baseClass}
          fetchSuggestions={fetchNameSuggestions}
        />
      );
    }

    if (field.name === 'beneficiary_name') {
      return (
        <AddressAutocomplete
          value={value}
          onChange={(v) => handleChange(field.name, v)}
          placeholder={field.placeholder}
          error={hasError ? errors[field.name] : undefined}
          className={baseClass}
          fetchSuggestions={fetchNameSuggestions}
        />
      );
    }

    if (field.name === 'family_name') {
      return (
        <NamePicker
          value={value}
          onChange={(v) => handleChange(field.name, v)}
          onSelect={(names) => handleBatchChange(names)}
          placeholder={field.placeholder}
          error={hasError ? errors[field.name] : undefined}
          className={baseClass}
        />
      );
    }

    if (field.type === 'select' && field.options) {
      return (
        <select
          className={baseClass}
          value={value}
          onChange={(e) => handleChange(field.name, e.target.value)}
        >
          <option value="">Select {field.label}</option>
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === 'number') {
      return (
        <input
          type="number"
          step="0.01"
          min="0"
          className={baseClass}
          value={value}
          onChange={(e) => handleChange(field.name, e.target.value)}
          placeholder={field.placeholder}
        />
      );
    }

    if (field.type === 'textarea') {
      return (
        <textarea
          className={baseClass}
          rows={3}
          value={value}
          onChange={(e) => handleChange(field.name, e.target.value)}
          placeholder={field.placeholder}
        />
      );
    }

    return (
      <input
        type="text"
        className={baseClass}
        value={value}
        onChange={(e) => handleChange(field.name, e.target.value)}
        placeholder={field.placeholder}
        readOnly={field.readOnly || undefined}
      />
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields
        .filter((f) => {
          if (f.showWhen) {
            return formData[f.showWhen.field] === f.showWhen.value;
          }
          return true;
        })
        .map((field) => (
          <div
            key={field.name}
            className={field.type === 'textarea' || field.name === 'business_activities' ? 'sm:col-span-2' : ''}
          >
            <label className="mb-1.5 block text-sm font-bold text-slate-700">
              {field.label}
              {field.required && <span className="ml-1 text-red-500">*</span>}
            </label>
            {renderInput(field)}
            {errors[field.name] && (
              <p className="mt-1 text-xs font-bold text-red-600">{errors[field.name]}</p>
            )}
          </div>
        ))}
    </div>
  );
}
