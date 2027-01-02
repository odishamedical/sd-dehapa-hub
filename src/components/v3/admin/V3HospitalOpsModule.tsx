"use client";

import React, { useCallback, useEffect, useState } from "react";
import { V3AdminRole } from "@/lib/v3AdminRoles";
import {
  DoctorAffiliationRecord,
  HospitalDepartmentRecord,
  HospitalRecord,
  OpdScheduleRecord,
  ProviderChangeRequestRecord,
} from "@/lib/v3BatchESchema";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  FileEdit,
  Layers,
  Plus,
  Stethoscope,
  X,
  XCircle,
} from "lucide-react";

interface Props {
  role: V3AdminRole;
  globalDistrict: string;
  authedFetch: (url: string, init?: RequestInit) => Promise<any>;
  onToast: (msg: string | null) => void;
}

export default function V3HospitalOpsModule({
  role,
  globalDistrict,
  authedFetch,
  onToast,
}: Props) {
  const [tab, setTab] = useState<"hospitals" | "departments" | "affiliations" | "schedules" | "changes">("hospitals");
  const [hospitals, setHospitals] = useState<HospitalRecord[]>([]);
  const [departments, setDepartments] = useState<HospitalDepartmentRecord[]>([]);
  const [affiliations, setAffiliations] = useState<DoctorAffiliationRecord[]>([]);
  const [schedules, setSchedules] = useState<OpdScheduleRecord[]>([]);
  const [changes, setChanges] = useState<ProviderChangeRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isTopAdmin = ["super_admin", "platform_admin"].includes(role);

  // Add Hospital modal
  const [hospOpen, setHospOpen] = useState(false);
  const [hospForm, setHospForm] = useState({
    name: "",
    district: "Sambalpur",
    city: "Sambalpur",
    serviceAreas: "Sambalpur, Burla",
    contactPhone: "",
  });

  // Add Department modal
  const [deptOpen, setDeptOpen] = useState(false);
  const [deptForm, setDeptForm] = useState({
    hospitalId: "",
    name: "",
    headDoctorName: "",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const distQ = globalDistrict !== "ALL" ? `?district=${encodeURIComponent(globalDistrict)}` : "";
      const [hData, dData, aData, sData] = await Promise.all([
        authedFetch(`/api/v3/admin/hospitals${distQ}`),
        authedFetch("/api/v3/admin/departments"),
        authedFetch("/api/v3/admin/affiliations"),
        authedFetch("/api/v3/admin/schedules"),
      ]);
      const hospList = hData.hospitals || [];
      setHospitals(hospList);
      if (hospList.length > 0 && !deptForm.hospitalId) {
        setDeptForm((f) => ({ ...f, hospitalId: hospList[0].id }));
      }
      setDepartments(dData.departments || []);
      setAffiliations(aData.affiliations || []);
      setSchedules(sData.schedules || []);
      if (isTopAdmin) {
        const cData = await authedFetch("/api/v3/admin/provider-changes");
        setChanges(cData.requests || []);
      }
    } catch (err: any) {
      onToast(err.message || "Failed to load Hospital Operations.");
    } finally {
      setLoading(false);
    }
  }, [authedFetch, globalDistrict, isTopAdmin, onToast, deptForm.hospitalId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/hospitals", {
        method: "POST",
        body: JSON.stringify(hospForm),
      });
      onToast(`Created hospital "${hospForm.name}".`);
      setHospOpen(false);
      setHospForm({ ...hospForm, name: "", contactPhone: "" });
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch("/api/v3/admin/departments", {
        method: "POST",
        body: JSON.stringify(deptForm),
      });
      onToast(`Created draft department "${deptForm.name}".`);
      setDeptOpen(false);
      setDeptForm({ ...deptForm, name: "", headDoctorName: "" });
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishHospital = async (h: HospitalRecord) => {
    try {
      await authedFetch(`/api/v3/admin/hospitals/${h.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          publicationStatus: h.publicationStatus === "published" ? "draft" : "published",
        }),
      });
      onToast(`Updated publication status for ${h.name}.`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  const handleApproveDept = async (d: HospitalDepartmentRecord) => {
    try {
      await authedFetch(`/api/v3/admin/departments/${d.id}`, {
        method: "PATCH",
        body: JSON.stringify({ approvalStatus: "approved", status: "published" }),
      });
      onToast(`Approved & published department "${d.name}".`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  const handleAffiliation = async (id: string, action: "approve" | "reject") => {
    try {
      await authedFetch(`/api/v3/admin/affiliations/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      onToast(`Doctor affiliation ${action}d.`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  const handleApproveSchedule = async (id: string) => {
    try {
      await authedFetch(`/api/v3/admin/schedules/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "approved" }),
      });
      onToast("Approved OPD schedule.");
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  const handleChangeReq = async (requestId: string, action: "approve" | "reject") => {
    try {
      await authedFetch("/api/v3/admin/provider-changes", {
        method: "PATCH",
        body: JSON.stringify({ requestId, action }),
      });
      onToast(`Sensitive provider change ${action}d.`);
      await loadAll();
    } catch (err: any) {
      onToast(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#D6E7F3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#092B4C] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#0878D1]" />
              Hospital &amp; Provider Operations
            </h2>
            <p className="text-xs text-slate-500">
              Manage hospitals, branches, departments, doctor affiliations, OPD schedules, and verified owner change requests.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {role !== "hospital_manager" && (
              <button
                type="button"
                onClick={() => setHospOpen(true)}
                className="inline-flex items-center gap-1.5 bg-[#0878D1] hover:bg-[#092B4C] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Hospital
              </button>
            )}
            <button
              type="button"
              onClick={() => setDeptOpen(true)}
              className="inline-flex items-center gap-1.5 bg-[#E8F4FD] text-[#092B4C] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Department
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["hospitals", `Hospitals (${hospitals.length})`, Building2],
            ["departments", `Departments (${departments.length})`, Layers],
            ["affiliations", `Affiliations (${affiliations.length})`, Stethoscope],
            ["schedules", `OPD Schedules (${schedules.length})`, CalendarClock],
            ...(isTopAdmin ? [["changes", `Self-Updates (${changes.length})`, FileEdit]] : []),
          ].map(([key, label, Icon]: any) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                tab === key
                  ? "bg-[#092B4C] text-white"
                  : "bg-[#F3F8FC] text-[#092B4C] hover:bg-[#E8F4FD]"
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[#7CE8DF]" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#D6E7F3] rounded-2xl shadow-xs divide-y divide-[#E8F1F8]">
        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">
            Loading hospital operations...
          </div>
        ) : tab === "hospitals" ? (
          hospitals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No hospitals found. Click &ldquo;Add Hospital&rdquo; to create a staging hospital.
            </div>
          ) : (
            hospitals.map((h) => (
              <div key={h.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{h.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        h.publicationStatus === "published"
                          ? "bg-teal-50 text-[#00A99D]"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {h.publicationStatus}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                      {h.verificationStatus}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {h.city}, {h.district} • Service Areas: {h.serviceAreas} • {h.branches.length} branches
                  </div>
                </div>
                {isTopAdmin && (
                  <button
                    type="button"
                    onClick={() => handlePublishHospital(h)}
                    className="px-3.5 py-2 rounded-xl bg-[#E8F4FD] text-[#0878D1] text-xs font-bold shrink-0 cursor-pointer"
                  >
                    {h.publicationStatus === "published" ? "Move to Draft" : "Approve & Publish"}
                  </button>
                )}
              </div>
            ))
          )
        ) : tab === "departments" ? (
          departments.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No departments created yet.</div>
          ) : (
            departments.map((d) => (
              <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{d.name}</span>
                    <span className="text-xs text-[#0878D1] font-semibold">({d.hospitalName})</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-extrabold uppercase">
                      {d.approvalStatus} • {d.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Head: {d.headDoctorName || "Unassigned"} • Slug: <code>{d.slug}</code>
                  </div>
                </div>
                {isTopAdmin && d.status !== "published" && (
                  <button
                    type="button"
                    onClick={() => handleApproveDept(d)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#00A99D] text-white text-xs font-bold cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Publish
                  </button>
                )}
              </div>
            ))
          )
        ) : tab === "affiliations" ? (
          affiliations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No doctor-hospital affiliation requests yet.</div>
          ) : (
            affiliations.map((a) => (
              <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{a.doctorName}</span>
                    <span className="text-xs text-slate-500">→ {a.hospitalName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0878D1] text-[10px] font-extrabold uppercase">
                      {a.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {a.roleTitle} {a.departmentName ? `• Dept: ${a.departmentName}` : ""}
                  </div>
                </div>
                {isTopAdmin && a.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAffiliation(a.id, "reject")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAffiliation(a.id, "approve")}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#00A99D] text-white text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                  </div>
                )}
              </div>
            ))
          )
        ) : tab === "schedules" ? (
          schedules.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No OPD schedules created yet.</div>
          ) : (
            schedules.map((s) => (
              <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#092B4C]">{s.doctorName}</span>
                    <span className="text-xs text-[#0878D1]">{s.hospitalName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#00A99D] text-[10px] font-extrabold uppercase">
                      {s.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {s.days.join(", ")} • {s.startTime}–{s.endTime} • Room {s.roomNo}
                  </div>
                </div>
                {isTopAdmin && s.status !== "approved" && (
                  <button
                    type="button"
                    onClick={() => handleApproveSchedule(s.id)}
                    className="px-3.5 py-2 rounded-xl bg-[#00A99D] text-white text-xs font-bold cursor-pointer"
                  >
                    Approve Schedule
                  </button>
                )}
              </div>
            ))
          )
        ) : changes.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No sensitive provider self-update requests pending.</div>
        ) : (
          changes.map((c) => (
            <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-sm font-bold text-[#092B4C]">
                  {c.providerName} <span className="text-xs font-normal text-slate-500">({c.ownerEmail})</span>
                </div>
                <div className="text-[11px] font-mono text-slate-600">
                  {JSON.stringify(c.proposedChanges)}
                </div>
              </div>
              {c.status === "pending_review" ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleChangeReq(c.id, "reject")}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeReq(c.id, "approve")}
                    className="px-3 py-1.5 rounded-xl bg-[#00A99D] text-white text-xs font-bold cursor-pointer"
                  >
                    Approve
                  </button>
                </div>
              ) : (
                <span className="text-xs font-bold uppercase text-slate-500">{c.status}</span>
              )}
            </div>
          ))
        )}
      </div>

      {/* Add Hospital Modal */}
      {hospOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateHospital} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Add Staging Hospital</h3>
              <button type="button" onClick={() => setHospOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <input required placeholder="Hospital Name *" value={hospForm.name} onChange={(e) => setHospForm({ ...hospForm, name: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="District *" value={hospForm.district} onChange={(e) => setHospForm({ ...hospForm, district: e.target.value })} className="px-3 py-2 border border-[#D6E7F3] rounded-xl" />
                <input required placeholder="City *" value={hospForm.city} onChange={(e) => setHospForm({ ...hospForm, city: e.target.value })} className="px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              </div>
              <input placeholder="Service Areas" value={hospForm.serviceAreas} onChange={(e) => setHospForm({ ...hospForm, serviceAreas: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input placeholder="Contact Phone" value={hospForm.contactPhone} onChange={(e) => setHospForm({ ...hospForm, contactPhone: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setHospOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">Create Draft</button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Add Department Modal */}
      {deptOpen && (
        <div className="fixed inset-0 z-[10000] bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateDept} className="bg-white rounded-2xl border border-[#D6E7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#092B4C] text-white px-5 py-4 flex items-center justify-between">
              <h3 className="text-sm font-black">Add Hospital Department</h3>
              <button type="button" onClick={() => setDeptOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <select value={deptForm.hospitalId} onChange={(e) => setDeptForm({ ...deptForm, hospitalId: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl bg-white">
                {hospitals.map((h) => (<option key={h.id} value={h.id}>{h.name}</option>))}
              </select>
              <input required placeholder="Department Name *" value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <input placeholder="Head Doctor Name" value={deptForm.headDoctorName} onChange={(e) => setDeptForm({ ...deptForm, headDoctorName: e.target.value })} className="w-full px-3 py-2 border border-[#D6E7F3] rounded-xl" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDeptOpen(false)} className="px-3 py-2 rounded-xl border border-[#D6E7F3] font-bold">Cancel</button>
                <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-[#0878D1] text-white font-bold">Create Draft</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
