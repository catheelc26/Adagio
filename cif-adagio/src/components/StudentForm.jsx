import { useState } from "react";
import { X, Camera, Copy, CheckCircle2 } from "lucide-react";
import { WEEKDAYS, levelsForGroup } from "../lib/constants";
import { genAccessCode, normalizePhoneVE, uid } from "../lib/format";
import { compressImage } from "../lib/image";
import { COLLECTIONS, setImage } from "../lib/db";
import { useAppData } from "../lib/AppDataContext";
import { Field, inputCls } from "./ui";
import { ReglamentoModal } from "./ReglamentoModal";

const emptyStudent = (defaultGroupId) => ({
  fullName: "",
  age: "",
  group: defaultGroupId || "",
  level: "",
  phone: "",
  email: "",
  address: "",
  cedula: "",
  sex: "",
  birthDate: "",
  hasExperience: false,
  experienceWhere: "",
  health: "",
  surgery: "",
  medications: "",
  isMinor: false,
  guardianName: "",
  guardianPhone: "",
  guardianEmail: "",
  emergencyName: "",
  emergencyPhone: "",
  emergencyRelationship: "",
  emergencyPhone2: "",
  scheduleFrequency: "",
  photoVideoConsent: "",
  termsAccepted: false,
  salsaModality: "individual",
  partnerFullName: "",
  partnerAge: "",
  billingMode: "mensual",
  status: "active",
  scholarshipType: "none",
  scholarshipDiscount: "",
  participationFeeExempt: false,
  participationFeeDiscount: "",
  paymentSchedule: "mensual",
  adminNotes: "",
  hasPhoto: false,
  isTestAccount: false,
});

/**
 * Crear/editar estudiante. En modo admin (isAdmin) expone campos internos
 * (beca, estado, notas). En modo autorregistro (representante) exige
 * aceptar el reglamento y al guardar genera el código de acceso.
 */
export function StudentForm({ student, isAdmin, extraFields, skipCodeScreen, onClose, onSaved }) {
  const { students, schedule, groups, toast } = useAppData();
  const [f, setF] = useState(() => {
    const base = emptyStudent(groups.items[0]?.id);
    return student ? { ...base, ...student } : base;
  });
  const [errors, setErrors] = useState({});
  const [photoPreview, setPhotoPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showReglamento, setShowReglamento] = useState(false);
  const [createdCode, setCreatedCode] = useState(null);
  const [createdId, setCreatedId] = useState(null);
  const [copied, setCopied] = useState(false);

  const set = (patch) => setF((prev) => ({ ...prev, ...patch }));
  const slotsForGroup = schedule.items.filter((s) => s.group === f.group);
  // La modalidad "por clase" solo tiene sentido si el grupo tiene un precio
  // por clase configurado (Ajustes → Grupos y precios) — antes esto estaba
  // fijo solo para "Adultos", así que un estudiante de cualquier otro grupo
  // con precio por clase (ej. Salsa) no tenía forma de quedar marcado así,
  // y seguía apareciendo como moroso de la mensualidad en vez de por clase.
  const currentGroup = groups.items.find((g) => g.id === f.group);
  const levels = levelsForGroup(f.group);
  const isSalsaPareja = f.group === "salsa" && f.salsaModality === "pareja";
  const groupScheduleText = slotsForGroup
    .map((s) => `${WEEKDAYS[s.weekday]} ${s.startTime}–${s.endTime}`)
    .join(" · ");

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file, 400, 0.75);
    setPhotoPreview(compressed);
  };

  const validate = () => {
    const e = {};
    if (!f.fullName.trim()) e.fullName = "Requerido";
    if (!(Number(f.age) > 0)) e.age = "Requerido";
    if (!f.phone.trim()) e.phone = "Requerido";
    if (!f.emergencyName.trim()) e.emergencyName = "Requerido";
    if (!f.emergencyPhone.trim()) e.emergencyPhone = "Requerido";
    if (f.isMinor) {
      if (!f.guardianName.trim()) e.guardianName = "Requerido";
      if (!f.guardianPhone.trim()) e.guardianPhone = "Requerido";
    }
    if (f.photoVideoConsent !== "si" && f.photoVideoConsent !== "no") e.photoVideoConsent = "Elige una opción";
    if (!isAdmin && !f.termsAccepted) e.termsAccepted = "Debes aceptar el reglamento";
    if (isSalsaPareja) {
      if (!f.partnerFullName.trim()) e.partnerFullName = "Requerido";
      if (!(Number(f.partnerAge) > 0)) e.partnerAge = "Requerido";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const level = levels.some((l) => l.id === f.level) ? f.level : "";
      const payload = {
        ...f,
        age: Number(f.age),
        level,
        partnerAge: isSalsaPareja ? Number(f.partnerAge) || 0 : 0,
        scholarshipDiscount: f.scholarshipType === "partial" ? Number(f.scholarshipDiscount) || 0 : 0,
        participationFeeDiscount: f.participationFeeExempt ? 0 : Number(f.participationFeeDiscount) || 0,
        scheduleFrequency: groupScheduleText,
        phone: normalizePhoneVE(f.phone),
        guardianPhone: normalizePhoneVE(f.guardianPhone),
        emergencyPhone: normalizePhoneVE(f.emergencyPhone),
        emergencyPhone2: normalizePhoneVE(f.emergencyPhone2),
      };

      let id = student?.id;
      if (id) {
        // si un representante actualiza su propio registro, lo marcamos para que
        // administración vea que hubo un cambio que vale la pena revisar.
        await students.update(id, isAdmin ? payload : { ...payload, pendingReview: true });
      } else {
        id = uid();
        const accessCode = genAccessCode();
        const extra = !isAdmin ? { pendingReview: true, source: "representante" } : {};
        await students.add({ ...payload, id, accessCode, hasPhoto: Boolean(photoPreview), ...extra, ...extraFields });
        if (!skipCodeScreen) {
          setCreatedCode(accessCode);
          setCreatedId(id);
        }
      }

      if (photoPreview) {
        await setImage(COLLECTIONS.studentPhotos, id, photoPreview);
        if (student?.id) await students.update(id, { hasPhoto: true });
      }

      if (student?.id || skipCodeScreen) {
        onSaved?.(id);
        onClose();
      }
      // si es un estudiante nuevo (y no se pidió saltar esa pantalla), se
      // muestra el código de acceso antes de cerrar
    } catch (err) {
      toast(err.message || "No se pudo guardar el estudiante.");
    } finally {
      setSaving(false);
    }
  };

  if (createdCode) {
    return (
      <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
        <div className="modal-panel w-full max-w-sm rounded-2xl bg-paper p-6 text-center shadow-2xl">
          <CheckCircle2 size={44} className="mx-auto mb-3 text-teal" />
          <h3 className="font-display mb-1 text-xl text-ink">¡Registro guardado!</h3>
          <p className="t13 mb-4 text-muted">Este es el código de acceso al portal. Guárdalo, lo necesitarás para entrar.</p>
          <div className="mb-4 flex items-center justify-center gap-2 rounded-xl bg-cream-dim py-3">
            <span className="font-display text-2xl tracking-[0.3em] text-ink">{createdCode}</span>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(createdCode);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="rounded-lg p-1.5 text-muted hover:bg-line hover:text-ink"
            >
              {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
            </button>
          </div>
          <button
            className="btn btn-primary w-full"
            onClick={() => {
              onSaved?.(createdId);
              onClose();
            }}
          >
            Continuar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="modal-panel max-h-[94vh] w-full overflow-y-auto rounded-t-2xl bg-cream shadow-2xl sm:max-w-xl sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-cream px-5 pb-3 pt-5">
          <h3 className="font-display text-lg text-ink">
            {student ? (isAdmin ? "Editar estudiante" : "Actualizar planilla de registro") : "Nuevo estudiante"}
          </h3>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6 p-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-cream-dim">
                {photoPreview ? <img src={photoPreview} alt="" className="h-full w-full object-cover" /> : <Camera size={22} className="text-faint" />}
              </div>
              <label className="absolute -bottom-1 -right-1 cursor-pointer rounded-full bg-ink p-1.5 text-cream">
                <Camera size={12} />
                <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              </label>
            </div>
            <p className="t12 text-muted">Foto del estudiante (opcional)</p>
          </div>

          <section className="space-y-4">
            <h4 className="t11 font-semibold uppercase tracking-wide text-bronze-dark">Datos básicos</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Field label={isSalsaPareja ? "Nombre completo (persona 1)" : "Nombre completo"} required>
                  <input className={inputCls} value={f.fullName} onChange={(e) => set({ fullName: e.target.value })} />
                  {errors.fullName && <p className="t11 mt-1 text-wine">{errors.fullName}</p>}
                </Field>
              </div>
              <Field label={isSalsaPareja ? "Edad (persona 1)" : "Edad"} required>
                <input type="number" className={inputCls} value={f.age} onChange={(e) => set({ age: e.target.value })} />
                {errors.age && <p className="t11 mt-1 text-wine">{errors.age}</p>}
              </Field>
              <Field label="Sexo">
                <select className={inputCls} value={f.sex} onChange={(e) => set({ sex: e.target.value })}>
                  <option value="">—</option>
                  <option value="F">Femenino</option>
                  <option value="M">Masculino</option>
                </select>
              </Field>
              <Field label="Cédula">
                <input className={inputCls} value={f.cedula} onChange={(e) => set({ cedula: e.target.value })} placeholder="V-00000000" />
              </Field>
              <Field label="Fecha de nacimiento">
                <input type="date" className={inputCls} value={f.birthDate} onChange={(e) => set({ birthDate: e.target.value })} />
              </Field>
              <Field label="Teléfono" required>
                <input className={inputCls} value={f.phone} onChange={(e) => set({ phone: e.target.value })} />
                {errors.phone && <p className="t11 mt-1 text-wine">{errors.phone}</p>}
              </Field>
              <Field label="Correo">
                <input type="email" className={inputCls} value={f.email} onChange={(e) => set({ email: e.target.value })} />
              </Field>
              <div className="col-span-2">
                <Field label="Dirección">
                  <input className={inputCls} value={f.address} onChange={(e) => set({ address: e.target.value })} />
                </Field>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h4 className="t11 font-semibold uppercase tracking-wide text-bronze-dark">Grupo y horario</h4>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Grupo" required>
                <select className={inputCls} value={f.group} onChange={(e) => set({ group: e.target.value, level: "" })}>
                  {groups.items.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </Field>
              {levels.length > 0 && (
                <Field label="Nivel">
                  <select className={inputCls} value={f.level} onChange={(e) => set({ level: e.target.value })}>
                    <option value="">—</option>
                    {levels.map((l) => (
                      <option key={l.id} value={l.id}>{l.label}</option>
                    ))}
                  </select>
                </Field>
              )}
              {f.group === "salsa" && (
                <>
                  <Field label="Modalidad">
                    <select className={inputCls} value={f.salsaModality} onChange={(e) => set({ salsaModality: e.target.value })}>
                      <option value="individual">Individual</option>
                      <option value="pareja">En pareja</option>
                    </select>
                  </Field>
                  {isSalsaPareja && (
                    <div className="col-span-2 rounded-xl border border-dashed border-line p-3">
                      <p className="t11 mb-3 font-medium text-muted">
                        Un solo registro para las dos personas — pagan juntas, un solo pago cubre a ambas.
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <Field label="Nombre completo (persona 2)" required>
                            <input className={inputCls} value={f.partnerFullName} onChange={(e) => set({ partnerFullName: e.target.value })} />
                            {errors.partnerFullName && <p className="t11 mt-1 text-wine">{errors.partnerFullName}</p>}
                          </Field>
                        </div>
                        <Field label="Edad (persona 2)" required>
                          <input type="number" className={inputCls} value={f.partnerAge} onChange={(e) => set({ partnerAge: e.target.value })} />
                          {errors.partnerAge && <p className="t11 mt-1 text-wine">{errors.partnerAge}</p>}
                        </Field>
                      </div>
                    </div>
                  )}
                </>
              )}
              {currentGroup?.classPrice > 0 && (
                <Field label="Modalidad de facturación">
                  <select className={inputCls} value={f.billingMode} onChange={(e) => set({ billingMode: e.target.value })}>
                    <option value="mensual">Mensual</option>
                    <option value="por_clase">Por clase</option>
                  </select>
                </Field>
              )}
              <div className="col-span-2">
                <Field label="Horario del grupo">
                  {slotsForGroup.length > 0 ? (
                    <div className="space-y-1 rounded-lg bg-cream-dim px-3 py-2.5">
                      {slotsForGroup.map((s) => (
                        <p key={s.id} className="t13 text-ink">{WEEKDAYS[s.weekday]} · {s.startTime}–{s.endTime}</p>
                      ))}
                    </div>
                  ) : (
                    <p className="t13 rounded-lg bg-cream-dim px-3 py-2.5 text-muted">
                      Aún no hay horario configurado para este grupo. Te contactaremos para coordinarlo.
                    </p>
                  )}
                </Field>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h4 className="t11 font-semibold uppercase tracking-wide text-bronze-dark">Experiencia y salud</h4>
            <label className="flex items-center gap-2 t13 text-ink">
              <input type="checkbox" checked={f.hasExperience} onChange={(e) => set({ hasExperience: e.target.checked })} /> Tiene experiencia previa en danza
            </label>
            {f.hasExperience && (
              <Field label="¿Dónde?">
                <input className={inputCls} value={f.experienceWhere} onChange={(e) => set({ experienceWhere: e.target.value })} />
              </Field>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Enfermedad / alergia">
                <input className={inputCls} value={f.health} onChange={(e) => set({ health: e.target.value })} />
              </Field>
              <Field label="Cirugías">
                <input className={inputCls} value={f.surgery} onChange={(e) => set({ surgery: e.target.value })} />
              </Field>
              <Field label="Medicamentos">
                <input className={inputCls} value={f.medications} onChange={(e) => set({ medications: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="space-y-4">
            <h4 className="t11 font-semibold uppercase tracking-wide text-bronze-dark">Representante y emergencia</h4>
            <label className="flex items-center gap-2 t13 text-ink">
              <input type="checkbox" checked={f.isMinor} onChange={(e) => set({ isMinor: e.target.checked })} /> Es menor de edad
            </label>
            {f.isMinor && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Nombre del representante" required>
                  <input className={inputCls} value={f.guardianName} onChange={(e) => set({ guardianName: e.target.value })} />
                  {errors.guardianName && <p className="t11 mt-1 text-wine">{errors.guardianName}</p>}
                </Field>
                <Field label="Teléfono del representante" required>
                  <input className={inputCls} value={f.guardianPhone} onChange={(e) => set({ guardianPhone: e.target.value })} />
                  {errors.guardianPhone && <p className="t11 mt-1 text-wine">{errors.guardianPhone}</p>}
                </Field>
                <Field label="Correo del representante">
                  <input type="email" className={inputCls} value={f.guardianEmail} onChange={(e) => set({ guardianEmail: e.target.value })} />
                </Field>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Contacto de emergencia" required>
                <input className={inputCls} value={f.emergencyName} onChange={(e) => set({ emergencyName: e.target.value })} />
                {errors.emergencyName && <p className="t11 mt-1 text-wine">{errors.emergencyName}</p>}
              </Field>
              <Field label="Parentesco">
                <input className={inputCls} value={f.emergencyRelationship} onChange={(e) => set({ emergencyRelationship: e.target.value })} />
              </Field>
              <Field label="Teléfono de emergencia" required>
                <input className={inputCls} value={f.emergencyPhone} onChange={(e) => set({ emergencyPhone: e.target.value })} />
                {errors.emergencyPhone && <p className="t11 mt-1 text-wine">{errors.emergencyPhone}</p>}
              </Field>
              <Field label="Teléfono de emergencia (2)">
                <input className={inputCls} value={f.emergencyPhone2} onChange={(e) => set({ emergencyPhone2: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="t11 font-semibold uppercase tracking-wide text-bronze-dark">Consentimientos</h4>
            <Field label="¿Autoriza el uso de fotos/videos en redes de la escuela?" required>
              <div className="mt-1 flex gap-3">
                {["si", "no"].map((v) => (
                  <label key={v} className={`t13 flex-1 cursor-pointer rounded-lg border px-3 py-2 text-center ${f.photoVideoConsent === v ? "border-teal bg-teal/10 text-teal-dark" : "border-line text-muted"}`}>
                    <input type="radio" className="hidden" checked={f.photoVideoConsent === v} onChange={() => set({ photoVideoConsent: v })} />
                    {v === "si" ? "Sí" : "No"}
                  </label>
                ))}
              </div>
              {errors.photoVideoConsent && <p className="t11 mt-1 text-wine">{errors.photoVideoConsent}</p>}
            </Field>
            {!isAdmin && (
              <label className="t13 flex items-start gap-2 text-ink">
                <input type="checkbox" className="mt-0.5" checked={f.termsAccepted} onChange={(e) => set({ termsAccepted: e.target.checked })} />
                <span>
                  He leído y acepto el{" "}
                  <button type="button" onClick={() => setShowReglamento(true)} className="font-medium text-teal underline">
                    reglamento de CIF Adagio
                  </button>
                  .
                </span>
              </label>
            )}
            {errors.termsAccepted && <p className="t11 text-wine">{errors.termsAccepted}</p>}
          </section>

          {isAdmin && (
            <section className="space-y-4 rounded-xl border border-dashed border-line p-4">
              <h4 className="t11 font-semibold uppercase tracking-wide text-bronze-dark">Solo administración</h4>
              {student?.accessCode && (
                <p className="t12 text-muted">Código de acceso al portal: <span className="font-display tracking-[0.15em] text-ink">{student.accessCode}</span></p>
              )}
              <div className="grid grid-cols-2 gap-4">
                <Field label="Estado">
                  <select className={inputCls} value={f.status} onChange={(e) => set({ status: e.target.value })}>
                    <option value="active">Activo</option>
                    <option value="inactive">Inactivo</option>
                  </select>
                </Field>
                <Field label="Modalidad de pago acordada">
                  <select className={inputCls} value={f.paymentSchedule} onChange={(e) => set({ paymentSchedule: e.target.value })}>
                    <option value="mensual">Mensual</option>
                    <option value="quincenal">Quincenal</option>
                    <option value="bimestral">Bimestral</option>
                  </select>
                </Field>
                <Field label="Beca">
                  <select className={inputCls} value={f.scholarshipType} onChange={(e) => set({ scholarshipType: e.target.value })}>
                    <option value="none">Sin beca</option>
                    <option value="partial">Parcial</option>
                    <option value="full">Completa</option>
                  </select>
                </Field>
                {f.scholarshipType === "partial" && (
                  <Field label="Descuento de beca ($)">
                    <input type="number" className={inputCls} value={f.scholarshipDiscount} onChange={(e) => set({ scholarshipDiscount: e.target.value })} />
                  </Field>
                )}
                <div className="col-span-2 flex items-center gap-2">
                  <input
                    id="participation-fee-exempt"
                    type="checkbox"
                    checked={!f.participationFeeExempt}
                    onChange={(e) => set({ participationFeeExempt: !e.target.checked })}
                  />
                  <label htmlFor="participation-fee-exempt" className="t13 text-ink">Paga cuotas de participación</label>
                </div>
                {!f.participationFeeExempt && (
                  <Field label="Rebaja en cuotas de participación ($)">
                    <input
                      type="number"
                      className={inputCls}
                      value={f.participationFeeDiscount}
                      onChange={(e) => set({ participationFeeDiscount: e.target.value })}
                    />
                  </Field>
                )}
                <div className="col-span-2">
                  <Field label="Notas internas">
                    <textarea rows={3} className={inputCls} value={f.adminNotes} onChange={(e) => set({ adminNotes: e.target.value })} />
                  </Field>
                </div>
                <div className="col-span-2 flex items-center gap-2 rounded-lg bg-bronze/10 p-2.5">
                  <input
                    id="is-test-account"
                    type="checkbox"
                    checked={f.isTestAccount}
                    onChange={(e) => set({ isTestAccount: e.target.checked })}
                  />
                  <label htmlFor="is-test-account" className="t13 text-ink">
                    Es una cuenta de pruebas — no cuenta en grupos ni en ninguna estadística (ni él ni sus pagos ni
                    su asistencia), pero sigue funcionando normal para probar la app.
                  </label>
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="sticky bottom-0 flex gap-3 border-t border-line bg-cream p-4">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancelar</button>
          <button onClick={submit} disabled={saving} className="btn btn-primary flex-1">
            {saving ? "Guardando…" : student && !isAdmin ? "Actualizar" : "Guardar"}
          </button>
        </div>
      </div>

      {showReglamento && <ReglamentoModal onClose={() => setShowReglamento(false)} />}
    </div>
  );
}
