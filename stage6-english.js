/* UKAABTABS® — Stage 6 English copy draft.
   Conservative exact-text replacement; source facts and Arabic text remain unchanged. */
(function () {
  "use strict";
  var copy = new Map([
    ["Memuat pengalaman", "Loading the experience"], ["Profil", "Profile"],
    ["Data Pribadi", "Personal Details"], ["Aktif", "Available"],
    ["Informasi pribadi dan sedikit tentang diri saya", "A little about me"],
    ["Nama", "Name"], ["Tempat / Tanggal Lahir", "Place / Date of Birth"],
    ["Golongan Darah", "Blood Type"], ["Pekerjaan", "Occupation"],
    ["Pelajar", "Student"], ["Hobi", "Interests"],
    ["Main Bola, Mancing, membaca", "Football, fishing, and reading"],
    ["Kembali ke Halaman Utama", "Back to Home"],
    ["Ada pertanyaan, ide, atau mau sekadar menyapa?", "Have a question, an idea, or just want to say hello?"],
    ["Beberapa foto dan karya yang menyimpan cerita dari kegiatan, kebersamaan, dan hal-hal yang pernah saya buat.", "A selection of photographs and creative work, capturing experiences, shared moments, and things I have made."],
    ["Pilih bagian yang ingin kamu lihat.", "Choose a section to explore."],
    ["Cerita dan dokumentasi kegiatan yang pernah saya lakukan bersama teman-teman.", "Stories and documentation of activities shared with friends."],
    ["Beberapa karya dan project yang pernah saya buat selama belajar hal baru.", "Selected projects created while learning and exploring new ideas."],
    ["Kumpulan foto dan momen yang ingin saya abadikan dalam galeri pribadi.", "A collection of photographs and moments preserved in my personal gallery."],
    ["Kumpulan hadist pilihan sebagai pengingat dalam kehidupan sehari-hari.", "Selected hadiths offering reminders for everyday life."],
    ["Selengkapnya", "Explore More"], ["Kegiatan yang pernah saya jalani", "Activities & Experiences"],
    ["Kegiatan Lomba Voli di Masyarakat", "Community Volleyball Tournament"],
    ["Kegiatan Futsal", "Futsal"], ["Kegiatan Foto Bersama", "A Moment Together"],
    ["Karya & Project Saya", "Selected Creative Work"], ["Koleksi Foto", "Photo Collection"],
    ["Momen yang Diabadikan", "Captured Moments"],
    ["Beberapa foto dan momen yang saya abadikan. Klik foto untuk melihat lebih dekat.", "A collection of moments captured along the way. Select a photo to take a closer look."],
    ["Kumpulan Hadist", "Selected Hadiths"],
    ["Beberapa hadist pilihan untuk menjadi pengingat dalam kehidupan sehari-hari.", "A selection of hadiths to serve as reminders in everyday life."],
    ["Semoga hadist-hadist ini dapat menjadi pengingat dan memberikan manfaat dalam kehidupan sehari-hari.", "May these hadiths serve as meaningful reminders in everyday life."],
    ["Aktifkan mode terang", "Enable light mode"], ["Aktifkan mode gelap", "Enable dark mode"],
    ["Mode terang", "Light mode"], ["Mode gelap", "Dark mode"],
    ["Lihat", "View"], ["Hadist", "Hadith"]
  ]);
  function translateTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), node;
    while ((node = walker.nextNode())) {
      var original = node.nodeValue, trimmed = original.trim();
      if (trimmed && copy.has(trimmed)) node.nodeValue = original.replace(trimmed, copy.get(trimmed));
    }
  }
  function translateAttributes(root) {
    root.querySelectorAll("[aria-label], [title], [alt]").forEach(function (el) {
      ["aria-label", "title", "alt"].forEach(function (attr) {
        var value = el.getAttribute(attr);
        if (value && copy.has(value)) el.setAttribute(attr, copy.get(value));
      });
    });
  }
  function run() { translateTextNodes(document.body); translateAttributes(document); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true });
  else run();
})();