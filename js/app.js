// Fungsi format mata uang Rupiah.
function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {style:"currency", currency:"IDR", maximumFractionDigits:0}).format(value);
}

// Membuat kartu konser dengan DOM.
function concertCard(concert) {
  return `<article class="concert-card">
    <div class="concert-art ${concert.art}">
      <span class="art-tag">${concert.tag}</span><span class="art-symbol">${concert.symbol}</span>
    </div>
    <div class="card-body">
      <div class="card-meta"><span>${concert.genre}</span><span>♫ LIVE EVENT</span></div>
      <h3>${concert.title}</h3>
      <p>▦ ${concert.date}</p><p>⌖ ${concert.location}</p>
      <div class="card-bottom"><div><div class="price-label">Tiket mulai dari</div><div class="price">${formatRupiah(concert.price)}</div></div>
      <a class="small-btn" href="pesanan.html?konser=${concert.id}">Pesan Tiket →</a></div>
    </div>
  </article>`;
}

// Selection dan looping untuk menampilkan daftar konser.
function renderConcerts(list, target) {
  const element = document.getElementById(target);
  if (!element) return;
  element.innerHTML = list.length ? list.map(concertCard).join("") : '<div class="empty-state">Konser tidak ditemukan. Coba kata kunci lain.</div>';
}

function getOrders() {
  return JSON.parse(localStorage.getItem("konserFestOrders") || "[]");
}
function saveOrders(orders) {
  localStorage.setItem("konserFestOrders", JSON.stringify(orders));
}

document.addEventListener("DOMContentLoaded", () => {
  // Menu responsif dengan EventListener.
  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");
  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => navLinks.classList.toggle("open"));
  }

  // Beranda: tampilkan tiga konser unggulan.
  renderConcerts(concerts.slice(0, 3), "featuredConcerts");

  // Halaman daftar konser: pencarian dan filter genre menggunakan jQuery.
  if (document.getElementById("allConcerts")) {
    const updateConcertList = () => {
      const keyword = $("#searchConcert").val().toLowerCase().trim();
      const genre = $("#genreFilter").val();
      const filtered = concerts.filter(item => {
        const matchText = item.title.toLowerCase().includes(keyword) || item.location.toLowerCase().includes(keyword);
        const matchGenre = genre === "Semua" || item.genre === genre;
        return matchText && matchGenre;
      });
      renderConcerts(filtered, "allConcerts");
      $("#resultCount").text(`${filtered.length} konser ditemukan`);
    };
    $("#searchConcert, #genreFilter").on("input change", updateConcertList);
    updateConcertList();
  }

  // Siapkan pilihan konser pada formulir.
  const concertSelect = document.getElementById("concertSelect");
  if (concertSelect) {
    concerts.forEach(item => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = `${item.title} — ${item.date}`;
      concertSelect.appendChild(option);
    });
    const selectedId = new URLSearchParams(window.location.search).get("konser");
    if (selectedId && concerts.some(item => item.id === Number(selectedId))) concertSelect.value = selectedId;
  }

  // Menghitung total harga berdasarkan kategori dan jumlah tiket.
  const categoryPrices = {Regular:150000, VIP:350000, VVIP:550000};
  const category = document.getElementById("ticketCategory");
  const quantity = document.getElementById("ticketQty");
  const total = document.getElementById("estimatedTotal");
  const updateTotal = () => {
    if (!total) return;
    const qty = Math.max(0, Number(quantity.value) || 0);
    total.textContent = formatRupiah((categoryPrices[category.value] || 0) * qty);
  };
  if (category && quantity) {
    category.addEventListener("change", updateTotal);
    quantity.addEventListener("input", updateTotal);
    updateTotal();
  }

  // Validasi dan penyimpanan pesanan ke LocalStorage.
  const bookingForm = document.getElementById("bookingForm");
  if (bookingForm) {
    bookingForm.addEventListener("submit", event => {
      event.preventDefault();
      const message = document.getElementById("formMessage");
      const name = document.getElementById("buyerName").value.trim();
      const email = document.getElementById("buyerEmail").value.trim();
      const phone = document.getElementById("buyerPhone").value.trim();
      const concertId = Number(concertSelect.value);
      const selectedCategory = category.value;
      const qty = Number(quantity.value);
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      const phoneValid = /^[0-9]{10,13}$/.test(phone);

      if (name.length < 3 || !emailValid || !phoneValid || !concertId || !selectedCategory || !Number.isInteger(qty) || qty < 1 || qty > 5) {
        message.textContent = "Periksa kembali data. Nama minimal 3 karakter, email harus valid, nomor 10–13 digit, dan jumlah tiket 1–5.";
        message.className = "form-message error";
        return;
      }

      const chosenConcert = concerts.find(item => item.id === concertId);
      const order = {
        id: Date.now(), name, email, phone, concert: chosenConcert.title,
        date: chosenConcert.date, category: selectedCategory, quantity: qty,
        total: categoryPrices[selectedCategory] * qty
      };
      const orders = getOrders();
      orders.unshift(order);
      saveOrders(orders);
      message.textContent = "Pemesanan berhasil disimpan! Lihat detailnya pada bagian Pesanan Tersimpan.";
      message.className = "form-message success";
      bookingForm.reset();
      updateTotal();
      renderOrders();
    });
  }

  // Menampilkan daftar pesanan yang tersimpan.
  function renderOrders() {
    const list = document.getElementById("orderList");
    if (!list) return;
    const orders = getOrders();
    if (!orders.length) {
      list.innerHTML = '<div class="empty-state">Belum ada pesanan. Silakan pilih konser dan pesan tiket terlebih dahulu.</div>';
      return;
    }
    list.innerHTML = orders.map(order => `<article class="order-item">
      <div><h3>${order.concert}</h3><p>${order.name} • ${order.email}</p><p>${order.date} • ${order.category} • ${order.quantity} tiket</p></div>
      <div class="order-total">${formatRupiah(order.total)}<p style="font-weight:400;color:#a4a6b8">ID #${String(order.id).slice(-6)}</p></div>
    </article>`).join("");
  }
  renderOrders();

  // Tombol hapus riwayat pesanan.
  const clearOrders = document.getElementById("clearOrders");
  if (clearOrders) {
    clearOrders.addEventListener("click", () => {
      if (getOrders().length && confirm("Yakin ingin menghapus semua riwayat pesanan?")) {
        saveOrders([]);
        renderOrders();
      }
    });
  }
});