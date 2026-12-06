import { useMemo, useState } from "react";
import {
  CalendarClock, CheckCircle2, Download, Gift, Image as ImageIcon, Mail, MessageCircle, Pencil, Plus, QrCode, ScanLine,
  Search, ShieldCheck, Star, Trash2, X,
} from "lucide-react";
import { useAppData } from "../../lib/AppDataContext";
import { matchesKnownRepresentative } from "../../lib/business";
import { isSeatTaken, seatKey, seatPrice, seatSection, showLabel, ticketsForShow } from "../../lib/tickets";
import { ticketContactText, uid, usd, waLink } from "../../lib/format";
import { COLLECTIONS } from "../../lib/db";
import { downloadTicketsPdf, emailTicketsPdf } from "../../lib/ticketsPdf";
import { ActionMenu, ConfirmDialog, Field, MenuItem, inputCls } from "../../components/ui";
import { SeatMap } from "../../components/SeatMap";
import { TicketScanner } from "../../components/TicketScanner";
import { ProofViewer } from "../../components/ProofViewer";

function ShowFormModal({ show, onClose }) {
  const { shows, toast } = useAppData();
  const [title, setTitle] = useState(show?.title || "");
  const [date, setDate] = useState(show?.date || "");
  const [time, setTime] = useState(show?.time || "");
  const [venue, setVenue] = useState(show?.venue || "");
  const [status, setStatus] = useState(show?.status || "abierto");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setError("");
    if (!title.trim()) return setError("Escribe el título de la función.");
    if (!date) return setError("Selecciona la fecha.");
    setSaving(true);
    try {
      const payload = { title: title.trim(), date, time: time.trim() || null, venue: venue.trim() || null, status };
      if (show?.id) await shows.update(show.id, payload);
      else await shows.add({ id: uid(), ...payload });
      toast(show?.id ? "Función actualizada." : "Función creada.");
      onClose();
    } catch (err) {
      setError(err.message || "No se pudo guardar la función.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="modal-panel w-full max-w-sm rounded-t-2xl bg-cream p-5 shadow-2xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-lg text-ink">{show?.id ? "Editar función" : "Nueva función"}</h3>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <div className="space-y-4">
          <Field label="Título" required>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Función de fin de año" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha" required>
              <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Hora">
              <input type="time" className={inputCls} value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
          <Field label="Lugar">
            <input className={inputCls} value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Ej. Teatro Municipal" />
          </Field>
          <Field label="Venta de entradas">
            <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="abierto">Abierta</option>
              <option value="cerrado">Cerrada</option>
            </select>
          </Field>
        </div>
        {error && <p className="t13 mt-3 text-wine">{error}</p>}
        <div className="mt-5 flex gap-3">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancelar</button>
          <button onClick={submit} disabled={saving} className="btn btn-primary flex-1">
            {saving ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Entradas de regalo (invitados, canjes, etc.) que no se pagan — quedan
// guardadas como una compra normal (mismo mapa de asientos, mismo PDF) pero
// con price: 0 y confirmed: true desde el momento en que se crean, así no
// aparecen como "por confirmar" ni inflan lo recaudado.
function ComplimentaryTicketModal({ show, onClose }) {
  const { tickets, toast } = useAppData();
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleSeat = (row, seat) => {
    setSelected((prev) => {
      const exists = prev.some((s) => s.row === row && s.seat === seat);
      if (exists) return prev.filter((s) => !(s.row === row && s.seat === seat));
      return [...prev, { row, seat }];
    });
  };

  const submit = async () => {
    setError("");
    if (!buyerName.trim()) return setError("Escribe el nombre de quien recibe las entradas.");
    if (selected.length === 0) return setError("Elige al menos un asiento.");

    const takenNow = selected.filter((s) => isSeatTaken(tickets.items, show.id, s.row, s.seat));
    if (takenNow.length > 0) {
      setSelected((prev) => prev.filter((s) => !takenNow.some((t) => t.row === s.row && t.seat === s.seat)));
      return setError("Alguien más ocupó uno de los asientos elegidos mientras completabas el formulario. Revisa tu selección.");
    }

    setSaving(true);
    try {
      const transactionId = uid();
      for (const seat of selected) {
        await tickets.add({
          id: uid(),
          transactionId,
          showId: show.id,
          row: seat.row,
          seat: seat.seat,
          price: 0,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim() || null,
          buyerEmail: buyerEmail.trim() || null,
          studentId: null,
          date: new Date().toISOString().slice(0, 10),
          method: null,
          reference: null,
          hasProof: false,
          confirmed: true,
          complimentary: true,
          reportedBy: "cortesia",
          checkedIn: false,
          checkedInAt: null,
        });
      }
      toast(`${selected.length} entrada${selected.length > 1 ? "s" : ""} de cortesía creada${selected.length > 1 ? "s" : ""}.`);
      onClose();
    } catch (err) {
      setError(err.message || "No se pudo crear la entrada de cortesía.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="modal-panel max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-2xl bg-cream p-5 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg text-ink">Entrada de cortesía</h3>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <p className="t12 text-muted">
          Para invitados que no pagan. Queda confirmada y marcada como cortesía desde que se crea — se puede descargar
          el PDF o enviarlo por correo igual que cualquier otra entrada.
        </p>
        <div className="space-y-3">
          <Field label="Nombre" required>
            <input
              className={inputCls}
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Nombre de quien recibe las entradas"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Teléfono">
              <input className={inputCls} value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} />
            </Field>
            <Field label="Correo">
              <input type="email" className={inputCls} value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} />
            </Field>
          </div>
        </div>
        <SeatMap showId={show.id} tickets={tickets.items} selected={selected.map((s) => seatKey(s.row, s.seat))} onToggle={toggleSeat} />
        {selected.length > 0 && (
          <p className="t12 text-center text-muted">
            {selected.length} asiento{selected.length > 1 ? "s" : ""} · {selected.map((s) => `${s.row}${s.seat}`).join(", ")}
          </p>
        )}
        {error && <p className="t13 text-wine">{error}</p>}
        <div className="flex gap-3">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancelar</button>
          <button onClick={submit} disabled={saving} className="btn btn-primary flex-1">
            {saving ? "Creando…" : "Crear entrada de cortesía"}
          </button>
        </div>
      </div>
    </div>
  );
}

// Cambiar la función de una compra ya hecha (la persona pidió otra fecha) —
// hay que volver a elegir asiento(s) en la función nueva, porque los
// puestos libres ahí no tienen por qué coincidir con los de la función
// original. Se mantiene el mismo comprador, el mismo estado de pago y el
// mismo comprobante; solo cambian la función y el o los asientos (y el
// precio, si el asiento nuevo queda en una sección distinta — lateral o
// centro — salvo que sea una entrada de cortesía, que siempre es $0).
function ChangeShowTicketModal({ group, currentShow, shows, onClose }) {
  const { tickets, toast } = useAppData();
  const otherShows = shows.items.filter((s) => s.id !== currentShow.id);
  const [showId, setShowId] = useState(otherShows[0]?.id || "");
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const toggleSeat = (row, seat) => {
    setSelected((prev) => {
      const exists = prev.some((s) => s.row === row && s.seat === seat);
      if (exists) return prev.filter((s) => !(s.row === row && s.seat === seat));
      if (prev.length >= group.length) return prev;
      return [...prev, { row, seat }];
    });
  };

  const submit = async () => {
    setError("");
    if (!showId) return setError("Selecciona la función nueva.");
    if (selected.length !== group.length) {
      return setError(`Elige ${group.length} asiento${group.length > 1 ? "s" : ""} (uno por cada entrada que se va a mover).`);
    }

    const takenNow = selected.filter((s) => isSeatTaken(tickets.items, showId, s.row, s.seat));
    if (takenNow.length > 0) {
      setSelected((prev) => prev.filter((s) => !takenNow.some((t) => t.row === s.row && t.seat === s.seat)));
      return setError("Alguien más ocupó uno de los asientos elegidos mientras completabas el formulario. Revisa tu selección.");
    }

    setSaving(true);
    try {
      for (let i = 0; i < group.length; i++) {
        const t = group[i];
        const seat = selected[i];
        await tickets.update(t.id, {
          showId,
          row: seat.row,
          seat: seat.seat,
          price: t.complimentary ? 0 : seatPrice(seat.seat),
          checkedIn: false,
          checkedInAt: null,
        });
      }
      const newShow = shows.items.find((s) => s.id === showId);
      toast(`Entrada${group.length > 1 ? "s" : ""} de ${group[0].buyerName} pasada${group.length > 1 ? "s" : ""} a "${newShow?.title}".`);
      onClose();
    } catch (err) {
      setError(err.message || "No se pudo cambiar la función.");
    } finally {
      setSaving(false);
    }
  };

  const targetShow = shows.items.find((s) => s.id === showId);

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="modal-panel max-h-[90vh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-2xl bg-cream p-5 shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg text-ink">Cambiar de función</h3>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <p className="t12 text-muted">
          {group[0].buyerName} — {group.length} asiento{group.length > 1 ? "s" : ""} en "{currentShow.title}". Elige la
          función nueva y los asientos ahí.
        </p>
        <Field label="Función nueva" required>
          <select className={inputCls} value={showId} onChange={(e) => { setShowId(e.target.value); setSelected([]); }}>
            {otherShows.length === 0 && <option value="">No hay otra función creada todavía</option>}
            {otherShows.map((s) => (
              <option key={s.id} value={s.id}>{s.title} — {s.date}</option>
            ))}
          </select>
        </Field>
        {targetShow && (
          <SeatMap
            showId={targetShow.id}
            tickets={tickets.items}
            selected={selected.map((s) => seatKey(s.row, s.seat))}
            onToggle={toggleSeat}
          />
        )}
        {selected.length > 0 && (
          <p className="t12 text-center text-muted">
            {selected.length} de {group.length} asiento{group.length > 1 ? "s" : ""} elegido{selected.length > 1 ? "s" : ""} ·{" "}
            {selected.map((s) => `${s.row}${s.seat}`).join(", ")}
          </p>
        )}
        {error && <p className="t13 text-wine">{error}</p>}
        <div className="flex gap-3">
          <button onClick={onClose} className="btn btn-ghost flex-1">Cancelar</button>
          <button onClick={submit} disabled={saving || !showId} className="btn btn-primary flex-1">
            {saving ? "Guardando…" : "Cambiar función"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ShowsView() {
  const { shows, students, tickets, toast } = useAppData();
  const sortedShows = useMemo(() => [...shows.items].sort((a, b) => (a.date < b.date ? -1 : 1)), [shows.items]);
  const [activeShowId, setActiveShowId] = useState(sortedShows[0]?.id || null);
  const [editingShow, setEditingShow] = useState(null);
  const [creatingShow, setCreatingShow] = useState(false);
  const [deletingShow, setDeletingShow] = useState(null);
  const [deletingTicket, setDeletingTicket] = useState(null);
  const [proofTx, setProofTx] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [issuingComplimentary, setIssuingComplimentary] = useState(false);
  // Guarda el grupo de entradas (ya armado) y la función de la que salen —
  // así, mientras el modal hace los cambios uno por uno, no se recalcula en
  // cada re-render a partir de showTickets (que va perdiendo esas entradas
  // apenas cada una pasa a la función nueva), y además funciona para una
  // entrada encontrada por el buscador, que puede ser de otra función
  // distinta a la que está activa en las pestañas.
  const [changingShow, setChangingShow] = useState(null); // { group, currentShow } | null
  const [clearingOrphans, setClearingOrphans] = useState(false);
  const [showOrphanDetail, setShowOrphanDetail] = useState(false);
  const [confirmingClearOrphans, setConfirmingClearOrphans] = useState(false);
  const [search, setSearch] = useState("");

  // Entradas de funciones que ya no existen — puede ser de pruebas que se
  // borraron antes de que eliminar una función se llevara también sus
  // entradas, PERO también puede ser una compra real: si alguien tenía la
  // página de comprar entradas abierta justo cuando se borró o se volvió a
  // crear una función, su compra quedó guardada apuntando a la función
  // vieja. Por eso ya no se borran con un solo clic sin avisar — se puede
  // ver el detalle de cada una (comprador, asientos, fecha) y, si es una
  // compra real, pasarla a la función activa en vez de borrarla.
  const orphanedTickets = useMemo(
    () => tickets.items.filter((t) => !shows.items.some((s) => s.id === t.showId)),
    [tickets.items, shows.items]
  );

  const reassignTicket = async (t) => {
    if (!activeShow) return;
    await tickets.update(t.id, { showId: activeShow.id });
    toast(`Entrada de ${t.buyerName} pasada a "${activeShow.title}".`);
  };

  const clearOrphanedTickets = async () => {
    setClearingOrphans(true);
    try {
      for (const t of orphanedTickets) {
        await tickets.remove(t.id);
      }
      toast(`${orphanedTickets.length} entrada${orphanedTickets.length > 1 ? "s" : ""} de funciones ya eliminadas, borrada${orphanedTickets.length > 1 ? "s" : ""}.`);
      setConfirmingClearOrphans(false);
    } finally {
      setClearingOrphans(false);
    }
  };

  const activeShow = sortedShows.find((s) => s.id === activeShowId) || sortedShows[0] || null;
  const showTickets = activeShow
    ? ticketsForShow(tickets.items, activeShow.id).sort((a, b) => (a.row === b.row ? a.seat - b.seat : a.row.localeCompare(b.row)))
    : [];
  const confirmedRevenue = showTickets.filter((t) => t.confirmed !== false).reduce((s, t) => s + t.price, 0);
  const pendingCount = showTickets.filter((t) => t.confirmed === false).length;
  const checkedInCount = showTickets.filter((t) => t.checkedIn).length;

  // Representante aunque haya comprado desde la página pública de entradas
  // (no desde su portal): comparamos su teléfono contra el de los
  // representantes ya registrados, no solo si quedó marcado reportedBy.
  const isRepresentativeBuyer = (t) => t.reportedBy === "representante" || matchesKnownRepresentative(students.items, t.buyerPhone);

  // Sobre TODAS las entradas (no solo las de la función activa) — así
  // sigue funcionando igual para una entrada de la función que se está
  // viendo, pero también sirve para una entrada que aparece por el
  // buscador y es de otra función (una transacción siempre es de una sola
  // función, así que no cambia nada para el uso de siempre).
  const transactionTickets = (t) => tickets.items.filter((x) => (x.transactionId || x.id) === (t.transactionId || t.id));

  // La función a la que de verdad pertenece una entrada — normalmente es
  // la función activa, pero cuando la entrada viene del buscador puede ser
  // cualquier otra.
  const showForTicket = (t) => shows.items.find((s) => s.id === t.showId) || null;

  // Buscador de entradas para administración — a diferencia de la pestaña
  // de la función activa, busca en TODAS las entradas de TODAS las
  // funciones (incluidas las que quedaron sin función, ver orphanedTickets
  // arriba), igual que el buscador de Pagos. Mismos criterios que el
  // buscador público de "Mis entradas" (nombre, teléfono, correo,
  // referencia) — sin el método de pago, porque casi todo el mundo paga
  // por pago móvil y eso no ayuda a encontrar a nadie.
  const normalizedSearch = search.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (normalizedSearch.length < 2) return [];
    return tickets.items
      .filter((t) => {
        const haystack = [t.buyerName, t.buyerPhone, t.buyerEmail, t.reference].filter(Boolean).join(" ").toLowerCase();
        return haystack.includes(normalizedSearch);
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [tickets.items, normalizedSearch]);
  const isSearching = normalizedSearch.length >= 2;

  // Botón manual "Enviar por correo" del menú — ahí sí avisa cada paso,
  // porque la persona lo pidió a propósito y quiere saber qué pasó.
  const emailTickets = async (t) => {
    if (!t.buyerEmail) return;
    toast("Enviando entradas por correo…");
    const result = await emailTicketsPdf(transactionTickets(t), showForTicket(t), { email: t.buyerEmail, buyerName: t.buyerName });
    toast(result.sent ? "Entradas enviadas por correo." : `No se pudo enviar el correo (${result.reason || "intenta de nuevo"}).`);
  };

  const confirmTicket = async (t) => {
    try {
      await tickets.update(t.id, { confirmed: true });
      // Mejor esfuerzo: si el comprador puso su correo, le mandamos las
      // entradas apenas se confirma el pago — así ya no depende de que
      // tome captura o descargue el PDF a tiempo. Si falla (sin Resend
      // configurado, sin internet, etc.) no afecta la confirmación del
      // pago, que ya quedó guardada, y solo se avisa si falló — si
      // funcionó, "Pago confirmado." ya fue suficiente aviso.
      //
      // Cuando la compra tiene varios asientos, cada uno se confirma por
      // separado — si mandáramos el correo en cada confirmación, le
      // llegarían 2 o 3 correos iguales por la misma compra. Por eso solo
      // se manda cuando ESTA confirmación deja ya todos los asientos de la
      // compra confirmados (el resto ya tenía que estarlo de antes).
      const siblings = transactionTickets(t).map((x) => (x.id === t.id ? { ...x, confirmed: true } : x));
      const allConfirmedNow = siblings.every((x) => x.confirmed !== false);
      if (t.buyerEmail && allConfirmedNow) {
        const result = await emailTicketsPdf(siblings, showForTicket(t), { email: t.buyerEmail, buyerName: t.buyerName });
        toast(result.sent ? "Pago confirmado y entradas enviadas por correo." : `Pago confirmado — no se pudo enviar el correo (${result.reason || "intenta de nuevo"}).`);
      } else {
        toast("Pago confirmado.");
      }
    } catch (err) {
      toast(err.message || "No se pudo confirmar el pago. Intenta de nuevo.");
    }
  };

  // Para convertir una entrada que ya se creó como venta normal (por
  // ejemplo, una hecha por error con un usuario de pruebas) en una entrada
  // de cortesía, sin tener que borrarla y volver a crearla.
  const markComplimentary = async (t) => {
    try {
      await tickets.update(t.id, { complimentary: true, price: 0, confirmed: true });
      toast("Entrada marcada como cortesía.");
    } catch (err) {
      toast(err.message || "No se pudo marcar como cortesía. Intenta de nuevo.");
    }
  };

  const toggleCheckIn = async (t) => {
    try {
      await tickets.update(t.id, { checkedIn: !t.checkedIn, checkedInAt: !t.checkedIn ? new Date().toISOString() : null });
    } catch (err) {
      toast(err.message || "No se pudo actualizar la entrada. Intenta de nuevo.");
    }
  };

  const handleDeleteTicket = async () => {
    if (!deletingTicket) return;
    await tickets.remove(deletingTicket.id);
    setDeletingTicket(null);
    toast("Entrada eliminada — el asiento vuelve a estar disponible.");
  };

  const handleDeleteShow = async () => {
    if (!deletingShow) return;
    const relatedTickets = ticketsForShow(tickets.items, deletingShow.id);
    for (const t of relatedTickets) {
      await tickets.remove(t.id);
    }
    await shows.remove(deletingShow.id);
    if (activeShowId === deletingShow.id) setActiveShowId(null);
    setDeletingShow(null);
    toast(
      relatedTickets.length > 0
        ? `Función y ${relatedTickets.length} entrada${relatedTickets.length > 1 ? "s" : ""} eliminadas.`
        : "Función eliminada."
    );
  };

  // Misma fila y mismo menú de acciones se usan tanto en la lista de la
  // función activa como en los resultados del buscador — ahí `showHint`
  // muestra a qué función pertenece cada una, porque los resultados pueden
  // venir de varias funciones distintas a la vez.
  const renderTicketRow = (t, { showHint = false } = {}) => {
    const ts = showForTicket(t);
    return (
      <div key={t.id} className="card flex items-center gap-3 p-3">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="t13 font-medium text-ink">{t.buyerName}</p>
            {isRepresentativeBuyer(t) && (
              <Star size={13} className="fill-bronze text-bronze" title="Representante de la escuela" />
            )}
            {t.confirmed === false && <span className="t10 rounded-full bg-bronze/15 px-2 py-0.5 font-medium text-bronze-dark">Por confirmar</span>}
            {t.complimentary && <span className="t10 flex items-center gap-1 rounded-full bg-teal/15 px-2 py-0.5 font-medium text-teal-dark"><Gift size={11} /> Cortesía</span>}
            {t.checkedIn && <span className="t10 flex items-center gap-1 rounded-full bg-teal/15 px-2 py-0.5 font-medium text-teal-dark"><ShieldCheck size={11} /> Escaneada</span>}
          </div>
          <p className="t11 text-muted">
            {showHint && <>{ts ? ts.title : "Sin función asignada"} · </>}
            Fila {t.row} · Asiento {t.seat} · {seatSection(t.seat)} · {t.buyerPhone}
          </p>
        </div>
        <span className="t13 font-medium text-ink">{usd(t.price)}</span>
        <ActionMenu>
          {t.confirmed === false && <MenuItem icon={<CheckCircle2 size={15} />} label="Confirmar pago" onClick={() => confirmTicket(t)} />}
          <MenuItem
            icon={<Download size={15} />}
            label="Descargar PDF"
            onClick={() => downloadTicketsPdf(transactionTickets(t), ts)}
          />
          {t.buyerEmail && (
            <MenuItem icon={<Mail size={15} />} label="Enviar por correo" onClick={() => emailTickets(t)} />
          )}
          {t.hasProof && <MenuItem icon={<ImageIcon size={15} />} label="Ver comprobante" onClick={() => setProofTx(t.transactionId || t.id)} />}
          {!t.complimentary && (
            <MenuItem icon={<Gift size={15} />} label="Marcar como cortesía" onClick={() => markComplimentary(t)} />
          )}
          <MenuItem
            icon={<MessageCircle size={15} />}
            label="Contactar por WhatsApp"
            onClick={() => window.open(waLink(t.buyerPhone, ticketContactText(t, ts)), "_blank", "noopener")}
          />
          {ts && sortedShows.length > 1 && (
            <MenuItem
              icon={<CalendarClock size={15} />}
              label="Cambiar de función"
              onClick={() => setChangingShow({ group: transactionTickets(t), currentShow: ts })}
            />
          )}
          <MenuItem icon={<QrCode size={15} />} label={t.checkedIn ? "Desmarcar escaneada" : "Marcar como escaneada"} onClick={() => toggleCheckIn(t)} />
          <MenuItem icon={<Trash2 size={15} />} label="Eliminar (liberar asiento)" danger onClick={() => setDeletingTicket(t)} />
        </ActionMenu>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-5 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-ink">Presentaciones</h1>
          <p className="t13 text-muted">Funciones, venta de entradas y verificación en la puerta.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setScanning(true)} className="btn btn-ghost">
            <ScanLine size={15} /> Escanear entrada
          </button>
          <button onClick={() => setCreatingShow(true)} className="btn btn-primary">
            <Plus size={15} /> Nueva función
          </button>
        </div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <input
          className="field-input pl-9"
          placeholder="Buscar entrada por nombre, teléfono, correo o referencia…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isSearching ? (
        <div className="space-y-2">
          <p className="t11 text-muted">
            {searchResults.length} resultado{searchResults.length === 1 ? "" : "s"} en todas las funciones.
          </p>
          {searchResults.length === 0 ? (
            <p className="t13 rounded-xl bg-cream-dim p-6 text-center text-muted">No se encontró ninguna entrada con esa búsqueda.</p>
          ) : (
            searchResults.map((t) => renderTicketRow(t, { showHint: true }))
          )}
        </div>
      ) : (
        <>
      {orphanedTickets.length > 0 && (
        <div className="space-y-3 rounded-xl bg-bronze/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="t13 text-ink">
              Hay {orphanedTickets.length} entrada{orphanedTickets.length > 1 ? "s" : ""} que no pertenece
              {orphanedTickets.length > 1 ? "n" : ""} a ninguna función actual — puede ser de pruebas, o una compra
              real de alguien que estaba comprando justo cuando se borró o se volvió a crear una función. Revisa el
              detalle antes de eliminarlas.
            </p>
            <div className="flex shrink-0 gap-2">
              <button onClick={() => setShowOrphanDetail((v) => !v)} className="btn btn-ghost whitespace-nowrap">
                {showOrphanDetail ? "Ocultar detalle" : "Ver detalle"}
              </button>
              <button onClick={() => setConfirmingClearOrphans(true)} disabled={clearingOrphans} className="btn btn-bronze whitespace-nowrap">
                Eliminarlas
              </button>
            </div>
          </div>

          {showOrphanDetail && (
            <div className="space-y-2">
              {orphanedTickets.map((t) => (
                <div key={t.id} className="card flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="t13 text-ink">{t.buyerName || "Sin nombre"}</p>
                    <p className="t11 text-muted">
                      Fila {t.row} · Asiento {t.seat} · {t.date || "sin fecha"} · {t.buyerPhone}
                      {t.confirmed === false ? " · Por confirmar" : " · Pago confirmado"}
                    </p>
                  </div>
                  <span className="t13 font-medium text-ink">{usd(t.price)}</span>
                  {activeShow && (
                    <button
                      onClick={() => reassignTicket(t)}
                      className="btn btn-ghost whitespace-nowrap"
                      title={`Pasar a "${activeShow.title}"`}
                    >
                      Pasar a "{activeShow.title}"
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {confirmingClearOrphans && (
        <ConfirmDialog
          title="Eliminar entradas sin función"
          message={`Vas a eliminar ${orphanedTickets.length} entrada${orphanedTickets.length > 1 ? "s" : ""} (revisa el detalle arriba primero — si alguna es de un comprador real, pásala a la función activa en vez de eliminarla). Esta acción no se puede deshacer.`}
          confirmLabel="Eliminar"
          destructive
          onConfirm={clearOrphanedTickets}
          onCancel={() => setConfirmingClearOrphans(false)}
        />
      )}

      {sortedShows.length === 0 ? (
        <p className="t13 rounded-xl bg-cream-dim p-6 text-center text-muted">Aún no has creado ninguna función.</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {sortedShows.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveShowId(s.id)}
                className={`t12 rounded-full px-3 py-1.5 font-medium ${activeShow?.id === s.id ? "bg-ink text-cream" : "bg-cream-dim text-muted hover:text-ink"}`}
              >
                {s.title}
                {s.status === "cerrado" && " · cerrada"}
              </button>
            ))}
          </div>

          {activeShow && (
            <>
              <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="t13 font-semibold text-ink">{activeShow.title}</p>
                  <p className="t12 text-muted">{showLabel(activeShow)}{activeShow.venue ? ` · ${activeShow.venue}` : ""}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setIssuingComplimentary(true)} className="btn btn-ghost">
                    <Gift size={14} /> Cortesía
                  </button>
                  <button onClick={() => setEditingShow(activeShow)} className="btn btn-ghost">
                    <Pencil size={14} /> Editar
                  </button>
                  <button onClick={() => setDeletingShow(activeShow)} className="rounded-lg p-2 text-wine hover:bg-wine/10">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="card p-3 text-center">
                  <p className="font-display text-xl text-ink">{showTickets.length}</p>
                  <p className="t11 text-muted">Entradas vendidas</p>
                </div>
                <div className="card p-3 text-center">
                  <p className="font-display text-xl text-ink">{usd(confirmedRevenue)}</p>
                  <p className="t11 text-muted">Cobrado{pendingCount > 0 ? ` · ${pendingCount} por confirmar` : ""}</p>
                </div>
                <div className="card p-3 text-center">
                  <p className="font-display text-xl text-ink">{checkedInCount}</p>
                  <p className="t11 text-muted">Escaneadas</p>
                </div>
              </div>

              {showTickets.some(isRepresentativeBuyer) && (
                <p className="t11 -mb-1 flex items-center gap-1 text-muted">
                  <Star size={11} className="fill-bronze text-bronze" /> = comprada por un representante de la escuela
                </p>
              )}
              {showTickets.some((t) => t.complimentary) && (
                <p className="t11 -mb-1 flex items-center gap-1 text-muted">
                  <Gift size={11} className="text-teal-dark" /> = entrada de cortesía (no se paga)
                </p>
              )}
              <div className="space-y-2">
                {showTickets.length === 0 && (
                  <p className="t13 rounded-xl bg-cream-dim p-6 text-center text-muted">Aún no se ha vendido ninguna entrada para esta función.</p>
                )}
                {showTickets.map((t) => renderTicketRow(t))}
              </div>
            </>
          )}
        </>
      )}
      </>
      )}

      {(creatingShow || editingShow) && (
        <ShowFormModal show={editingShow} onClose={() => { setCreatingShow(false); setEditingShow(null); }} />
      )}
      {scanning && <TicketScanner onClose={() => setScanning(false)} />}
      {issuingComplimentary && activeShow && (
        <ComplimentaryTicketModal show={activeShow} onClose={() => setIssuingComplimentary(false)} />
      )}
      {changingShow && (
        <ChangeShowTicketModal
          group={changingShow.group}
          currentShow={changingShow.currentShow}
          shows={shows}
          onClose={() => setChangingShow(null)}
        />
      )}
      {proofTx && <ProofViewer transactionId={proofTx} collection={COLLECTIONS.ticketProofs} onClose={() => setProofTx(null)} />}
      {deletingTicket && (
        <ConfirmDialog
          title="Eliminar entrada"
          message="El asiento quedará libre nuevamente y esta acción no se puede deshacer."
          confirmLabel="Eliminar"
          destructive
          onConfirm={handleDeleteTicket}
          onCancel={() => setDeletingTicket(null)}
        />
      )}
      {deletingShow && (
        <ConfirmDialog
          title="Eliminar función"
          message={(() => {
            const count = ticketsForShow(tickets.items, deletingShow.id).length;
            return count > 0
              ? `Se eliminará la función junto con ${count} entrada${count > 1 ? "s" : ""} vendida${count > 1 ? "s" : ""} (incluidas las ya confirmadas) — dejarán de verse en "Mis entradas" y en el portal de representantes. Esta acción no se puede deshacer.`
              : "Se eliminará la función. Esta acción no se puede deshacer.";
          })()}
          confirmLabel="Eliminar"
          destructive
          onConfirm={handleDeleteShow}
          onCancel={() => setDeletingShow(null)}
        />
      )}
    </div>
  );
}
