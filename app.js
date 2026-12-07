document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const $ = id => document.getElementById(id);
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[ch]));
  const money = value => Number(value || 0).toLocaleString("fr-FR") + " Ar";
  const today = () => new Date().toISOString().slice(0, 10);
  let toastTimer;

  function toast(message) {
    const box = $("toast");
    box.textContent = message;
    box.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove("show"), 2600);
  }
  function setText(id, value) { const el = $(id); if (el) el.textContent = value; }
  function safeDate(value) {
    if (!value) return "Non renseignée";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString("fr-FR");
  }
  function addRecord(containerId, title, lines, table, id, badgeText) {
    const container = $(containerId);
    const article = document.createElement("article");
    article.className = "record";
    const main = document.createElement("div");
    main.className = "record-main";
    const heading = document.createElement("div");
    heading.className = "record-title";
    heading.textContent = title;
    main.appendChild(heading);
    lines.forEach(line => {
      const p = document.createElement("div");
      p.className = "record-meta";
      p.textContent = line;
      main.appendChild(p);
    });
    if (badgeText) {
      const badge = document.createElement("span");
      badge.className = "badge" + (badgeText === "Confirmée" || badgeText === "Payé" ? " green" : badgeText === "Annulée" ? " red" : "");
      badge.textContent = badgeText;
      main.appendChild(badge);
    }
    const actions = document.createElement("div");
    actions.className = "record-actions";
    const del = document.createElement("button");
    del.className = "danger";
    del.type = "button";
    del.textContent = "Supprimer";
    del.addEventListener("click", () => {
      if (confirm("Voulez-vous vraiment supprimer cet élément ?")) {
        DB.remove(table, id);
        renderAll();
        toast("Élément supprimé.");
      }
    });
    actions.appendChild(del);
    article.append(main, actions);
    container.appendChild(article);
  }
  function showEmpty(containerId, message) {
    const container = $(containerId);
    if (!container.children.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = message;
      container.appendChild(p);
    }
  }

  // Navigation entre les pages
  function navigate(page) {
    document.querySelectorAll(".page").forEach(el => el.classList.toggle("active", el.id === "page-" + page));
    document.querySelectorAll("[data-page]").forEach(el => el.classList.toggle("active", el.dataset.page === page));
    $("sidebar")?.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (page === "reservations" || page === "payments") refreshSelects();
  }
  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => navigate(button.dataset.page));
  });
  $("menuToggle").addEventListener("click", () => $("sidebar").classList.toggle("open"));

  function renderVehicles() {
    const data = DB.get("vehicles");
    $("vehicleList").innerHTML = "";
    setText("vehicleTotal", data.length);
    data.forEach(v => addRecord("vehicleList",
      `${v.registration} — ${v.brand} ${v.model}`,
      [`Type : ${v.type === "BUS" ? "Bus" : "Taxi-brousse"}`, `Capacité : ${v.capacity} places`, `État : ${v.status || "Disponible"}`],
      "vehicles", v.id, v.status || "Disponible"));
    showEmpty("vehicleList", "Aucun véhicule enregistré.");
  }
  $("vehicleForm").addEventListener("submit", event => {
    event.preventDefault();
    const vehicle = {
      registration: $("registration").value.trim().toUpperCase(),
      brand: $("brand").value.trim(), model: $("model").value.trim(),
      capacity: Number($("capacity").value), type: $("vehicleType").value,
      status: $("vehicleStatus").value
    };
    if (!vehicle.registration || !vehicle.brand || !vehicle.model || vehicle.capacity < 1) return toast("Vérifiez les informations du véhicule.");
    if (DB.get("vehicles").some(v => v.registration.toLowerCase() === vehicle.registration.toLowerCase())) return toast("Cette immatriculation existe déjà.");
    DB.add("vehicles", vehicle);
    event.target.reset(); renderAll(); toast("Véhicule ajouté avec succès.");
  });

  function renderPassengers() {
    const data = DB.get("passengers");
    $("passengerList").innerHTML = "";
    setText("passengerTotal", data.length);
    data.forEach(p => addRecord("passengerList", `${p.name} ${p.firstName}`,
      [`Téléphone : ${p.phone}`, `Email : ${p.email || "Non renseigné"}`],
      "passengers", p.id));
    showEmpty("passengerList", "Aucun passager enregistré.");
  }
  $("passengerForm").addEventListener("submit", event => {
    event.preventDefault();
    const p = {
      name: $("passengerName").value.trim(),
      firstName: $("passengerFirstName").value.trim(),
      phone: $("passengerPhone").value.trim(),
      email: $("passengerEmail").value.trim()
    };
    if (!p.name || !p.firstName || !p.phone) return toast("Remplissez le nom, le prénom et le téléphone.");
    if (DB.get("passengers").some(x => x.phone === p.phone)) return toast("Ce numéro de téléphone existe déjà.");
    DB.add("passengers", p);
    event.target.reset(); renderAll(); toast("Passager ajouté avec succès.");
  });

  function renderFlights() {
    const data = DB.get("flights");
    $("flightList").innerHTML = "";
    setText("flightTotal", data.length);
    data.forEach(f => addRecord("flightList", f.number,
      [`Trajet : ${f.departure} → ${f.arrival}`, `Départ : ${safeDate(f.departureDate)}`, `Arrivée : ${safeDate(f.arrivalDate)}`, `Capacité : ${f.capacity} places`],
      "flights", f.id));
    showEmpty("flightList", "Aucun vol enregistré.");
  }
  $("flightForm").addEventListener("submit", event => {
    event.preventDefault();
    const f = {
      number: $("flightNumber").value.trim().toUpperCase(),
      departure: $("flightDeparture").value.trim(),
      arrival: $("flightArrival").value.trim(),
      departureDate: $("flightDate").value,
      arrivalDate: $("arrivalDate").value,
      capacity: Number($("flightCapacity").value)
    };
    if (!f.number || !f.departure || !f.arrival || !f.departureDate || !f.arrivalDate || f.capacity < 1) return toast("Remplissez correctement tous les champs du vol.");
    if (f.departure.toLowerCase() === f.arrival.toLowerCase()) return toast("Les aéroports doivent être différents.");
    if (new Date(f.arrivalDate) <= new Date(f.departureDate)) return toast("L'arrivée doit être après le départ.");
    if (DB.get("flights").some(x => x.number.toLowerCase() === f.number.toLowerCase())) return toast("Ce numéro de vol existe déjà.");
    DB.add("flights", f);
    event.target.reset(); renderAll(); toast("Vol ajouté avec succès.");
  });

  function refreshSelects() {
    const passengers = DB.get("passengers");
    const flights = DB.get("flights");
    const vehicles = DB.get("vehicles");
    const reservations = DB.get("reservations");
    const pSelect = $("reservationPassenger");
    const service = $("reservationService");
    const paymentReservation = $("paymentReservation");
    const type = $("reservationType").value;
    pSelect.innerHTML = '<option value="">Choisir un passager</option>';
    passengers.forEach(p => pSelect.add(new Option(`${p.name} ${p.firstName} — ${p.phone}`, p.id)));
    service.innerHTML = type === "Vol" ? '<option value="">Choisir un vol</option>' : '<option value="">Choisir un véhicule</option>';
    (type === "Vol" ? flights : vehicles).forEach(item => {
      const label = type === "Vol"
        ? `${item.number} — ${item.departure} → ${item.arrival}`
        : `${item.registration} — ${item.brand} ${item.model}`;
      service.add(new Option(label, item.id));
    });
    paymentReservation.innerHTML = '<option value="">Choisir une réservation</option>';
    reservations.forEach(r => {
      const passenger = passengers.find(p => p.id === r.passengerId);
      paymentReservation.add(new Option(`${r.code} — ${passenger ? passenger.name + " " + passenger.firstName : "Passager supprimé"} — ${money(r.amount)}`, r.id));
    });
  }
  $("reservationType").addEventListener("change", () => {
    $("reservationServiceLabel").firstChild.textContent = $("reservationType").value === "Vol" ? "Vol" : "Véhicule";
    refreshSelects();
  });

  function renderReservations() {
    const data = DB.get("reservations");
    const passengers = DB.get("passengers");
    const flights = DB.get("flights");
    const vehicles = DB.get("vehicles");
    $("reservationList").innerHTML = "";
    setText("reservationTotal", data.length);
    data.forEach(r => {
      const p = passengers.find(x => x.id === r.passengerId);
      const service = r.type === "Vol" ? flights.find(x => x.id === r.serviceId) : vehicles.find(x => x.id === r.serviceId);
      const serviceName = !service ? "Service supprimé" : r.type === "Vol" ? `${service.number} (${service.departure} → ${service.arrival})` : `${service.registration} (${service.brand} ${service.model})`;
      addRecord("reservationList", r.code,
        [`Passager : ${p ? p.name + " " + p.firstName : "Passager supprimé"}`, `Transport : ${r.type} — ${serviceName}`, `Date : ${r.date} | Places : ${r.seats}`, `Montant : ${money(r.amount)}`],
        "reservations", r.id, r.status);
    });
    showEmpty("reservationList", "Aucune réservation enregistrée.");
  }
  $("reservationForm").addEventListener("submit", event => {
    event.preventDefault();
    const passengerId = $("reservationPassenger").value;
    const type = $("reservationType").value;
    const serviceId = $("reservationService").value;
    const seats = Number($("reservationSeats").value);
    const amount = Number($("reservationAmount").value);
    const service = DB.get(type === "Vol" ? "flights" : "vehicles").find(x => x.id === serviceId);
    if (!passengerId || !service || seats < 1 || amount < 0 || !$("reservationDate").value) return toast("Complétez la réservation. Vérifiez le passager et le transport.");
    if (seats > Number(service.capacity)) return toast("Le nombre de places dépasse la capacité du transport.");
    const r = {
      code: "RES-" + String(Date.now()).slice(-8),
      passengerId, type, serviceId, date: $("reservationDate").value,
      seats, amount, status: $("reservationStatus").value
    };
    DB.add("reservations", r);
    event.target.reset(); $("reservationDate").value = today(); refreshSelects(); renderAll(); toast("Réservation enregistrée.");
  });

  function renderPayments() {
    const data = DB.get("payments");
    const reservations = DB.get("reservations");
    $("paymentList").innerHTML = "";
    setText("paymentTotal", data.length);
    data.forEach(p => {
      const r = reservations.find(x => x.id === p.reservationId);
      addRecord("paymentList", `Paiement ${money(p.amount)}`,
        [`Réservation : ${r ? r.code : "Réservation supprimée"}`, `Mode : ${p.method}`, `Date : ${p.date}`],
        "payments", p.id, "Payé");
    });
    showEmpty("paymentList", "Aucun paiement enregistré.");
  }
  $("paymentForm").addEventListener("submit", event => {
    event.preventDefault();
    const payment = {
      reservationId: $("paymentReservation").value,
      amount: Number($("paymentAmount").value),
      method: $("paymentMethod").value,
      date: $("paymentDate").value
    };
    if (!payment.reservationId || payment.amount <= 0 || !payment.date) return toast("Complétez les informations du paiement.");
    DB.add("payments", payment);
    event.target.reset(); $("paymentDate").value = today(); renderAll(); toast("Paiement enregistré.");
  });

  function renderDashboard() {
    const vehicles = DB.get("vehicles"), passengers = DB.get("passengers");
    const flights = DB.get("flights"), reservations = DB.get("reservations"), payments = DB.get("payments");
    setText("statVehicles", vehicles.length);
    setText("statPassengers", passengers.length);
    setText("statFlights", flights.length);
    setText("statReservations", reservations.length);
    setText("statPayments", payments.length);
    setText("statRevenue", money(payments.reduce((sum, p) => sum + Number(p.amount || 0), 0)));
    const activity = $("recentActivities");
    activity.innerHTML = "";
    DB.get("activities").slice(0, 8).forEach(a => {
      const div = document.createElement("div"); div.className = "activity";
      div.textContent = a.message;
      const small = document.createElement("small"); small.textContent = a.date;
      div.appendChild(small); activity.appendChild(div);
    });
    showEmpty("recentActivities", "Aucune activité enregistrée.");
  }
  function renderReports() {
    const vehicles = DB.get("vehicles"), passengers = DB.get("passengers");
    const flights = DB.get("flights"), reservations = DB.get("reservations"), payments = DB.get("payments");
    const revenue = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    $("reportSummary").innerHTML = "";
    [
      ["Véhicules", vehicles.length], ["Passagers", passengers.length],
      ["Vols", flights.length], ["Réservations", reservations.length],
      ["Paiements", payments.length], ["Total encaissé", money(revenue)]
    ].forEach(([label, value]) => {
      const card = document.createElement("article"); card.className = "stat-card";
      const div = document.createElement("div"); const small = document.createElement("small"); small.textContent = label;
      const strong = document.createElement("strong"); strong.textContent = value;
      div.append(small, strong); card.appendChild(div); $("reportSummary").appendChild(card);
    });
    const counts = ["En attente", "Confirmée", "Annulée"].map(status => [status, reservations.filter(r => r.status === status).length]);
    $("reservationReport").innerHTML = "";
    counts.forEach(([label, count]) => {
      const row = document.createElement("div"); row.className = "report-row";
      const a = document.createElement("span"); a.textContent = label;
      const b = document.createElement("strong"); b.textContent = count;
      row.append(a, b); $("reservationReport").appendChild(row);
    });
  }

  function renderAll() {
    renderVehicles(); renderPassengers(); renderFlights();
    renderReservations(); renderPayments(); renderDashboard(); renderReports();
    refreshSelects();
  }

  $("exportButton").addEventListener("click", () => {
    const backup = {};
    DB.keys.forEach(key => backup[key] = DB.get(key));
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "madatransport-sauvegarde.json";
    link.click(); URL.revokeObjectURL(url);
    toast("Sauvegarde préparée.");
  });
  $("importButton").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !Array.isArray(data.vehicles) || !Array.isArray(data.passengers) || !Array.isArray(data.flights)) throw new Error("Format invalide");
      if (confirm("Importer cette sauvegarde remplacera les données actuelles. Continuer ?")) {
        DB.replaceAll(data); renderAll(); toast("Sauvegarde importée.");
      }
    } catch (error) { toast("Fichier JSON invalide ou illisible."); }
    event.target.value = "";
  });

  $("reservationDate").value = today();
  $("paymentDate").value = today();
  renderAll();
});
