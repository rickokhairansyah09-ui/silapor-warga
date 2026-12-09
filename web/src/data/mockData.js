export const CATEGORIES = [
  { id: 'infrastruktur', name: 'Jalan & Infrastruktur', icon: 'Construction', color: 'blue', desc: 'Jalan berlubang, jembatan rusak, trotoar ambles' },
  { id: 'sampah', name: 'Sampah & Kebersihan', icon: 'Trash2', color: 'emerald', desc: 'Tumpukan sampah liar, TPS overload, sungai kotor' },
  { id: 'penerangan', name: 'Penerangan & Kelistrikan', icon: 'Lightbulb', color: 'amber', desc: 'Lampu PJU mati, kabel semrawut membahayakan' },
  { id: 'drainase', name: 'Drainase & Banjir', icon: 'Waves', color: 'cyan', desc: 'Saluran air mampet, genangan air hujan, tanggul retak' },
  { id: 'keamanan', name: 'Keamanan & Ketertiban', icon: 'ShieldAlert', color: 'red', desc: 'Gangguan ketertiban, parkir liar, balap liar' },
  { id: 'pelayanan', name: 'Pelayanan Publik', icon: 'Building2', color: 'purple', desc: 'Keluhan administrasi kelurahan/kecamatan, antrean' },
];

export const DEPARTMENTS = [
  { id: 'dinas-pu', name: 'Dinas Pekerjaan Umum & Penataan Ruang (PUPR)', short: 'Dinas PUPR', category: 'infrastruktur', color: 'blue' },
  { id: 'dinas-lh', name: 'Dinas Lingkungan Hidup & Kebersihan (DLHK)', short: 'Dinas DLHK', category: 'sampah', color: 'emerald' },
  { id: 'dishub', name: 'Dinas Perhubungan (Dishub)', short: 'Dishub', category: 'penerangan', color: 'amber' },
  { id: 'satpol-pp', name: 'Satuan Polisi Pamong Praja (Satpol PP)', short: 'Satpol PP', category: 'keamanan', color: 'red' },
  { id: 'dinas-sda', name: 'Dinas Sumber Daya Air & Drainase', short: 'Dinas SDA', category: 'drainase', color: 'cyan' },
];

export const STATUS_LIST = [
  { id: 'menunggu', label: 'Menunggu Verifikasi', step: 1, color: 'bg-amber-100 text-amber-800 border-amber-300' },
  { id: 'diverifikasi', label: 'Diverifikasi', step: 2, color: 'bg-sky-100 text-sky-800 border-sky-300' },
  { id: 'didisposisi', label: 'Telah Didisposisi', step: 3, color: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
  { id: 'diproses', label: 'Sedang Dikerjakan', step: 4, color: 'bg-purple-100 text-purple-800 border-purple-300' },
  { id: 'selesai', label: 'Selesai Ditangani', step: 5, color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { id: 'ditolak', label: 'Ditolak', step: 0, color: 'bg-rose-100 text-rose-800 border-rose-300' },
];

export const INITIAL_REPORTS = [
  {
    id: 'LAP-2026-001',
    title: 'Jalan Ambles dan Berlubang Dalam Membahayakan Pengendara',
    description: 'Terdapat lubang berdiameter sekitar 1.2 meter dan kedalaman 15 cm di dekat pertigaan jalan utama. Sudah ada 2 pengendara motor yang hampir terjatuh saat hujan malam hari.',
    category: 'infrastruktur',
    status: 'selesai',
    priority: 'Tinggi',
    isAnonymous: false,
    reporter: {
      name: 'Budi Santoso',
      nik: '3201123456780001',
      email: 'budi.santoso@email.com',
      phone: '081298765432'
    },
    location: {
      address: 'Jl. Pemuda No. 45, RT 03/RW 07, Kelurahan Melati',
      lat: -6.2088,
      lng: 106.8456,
      accuracy: '8 meter (Akurasi Tinggi)'
    },
    photos: {
      before: 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800&auto=format&fit=crop&q=80',
      after: 'https://images.unsplash.com/photo-1584463699042-30d879201509?w=800&auto=format&fit=crop&q=80'
    },
    disposition: {
      departmentId: 'dinas-pu',
      departmentName: 'Dinas Pekerjaan Umum & Penataan Ruang (PUPR)',
      dispatcherName: 'Hendra Wijaya (Admin Dispatcher)',
      dispatchedAt: '2026-10-12T09:15:00',
      slaHours: 48,
      slaDeadline: '2026-10-14T09:15:00',
      notes: 'Segera lakukan pengaspalan ulang dan perataan permukaan jalan sebelum curah hujan tinggi.'
    },
    resolution: {
      officerName: 'Agus Pratama & Tim Reaksi Cepat PU',
      startedAt: '2026-10-12T13:30:00',
      completedAt: '2026-10-13T16:45:00',
      notes: 'Pekerjaan penambalan cold-mix dan pemadatan aspal hotmix telah rampung 100%. Rambu pengeringan telah diangkat dan jalan sudah dibuka kembali secara aman.',
      proofPhoto: 'https://images.unsplash.com/photo-1584463699042-30d879201509?w=800&auto=format&fit=crop&q=80'
    },
    rating: {
      stars: 5,
      feedback: 'Luar biasa cepat responnya! Kemarin lapor, hari ini sudah mulus diaspal. Terima kasih Pemkot!',
      createdAt: '2026-10-13T18:00:00'
    },
    timeline: [
      { status: 'menunggu', title: 'Laporan Diterima Sistem', time: '2026-10-12T08:30:00', actor: 'Budi Santoso (Warga)', note: 'Laporan berhasil dibuat dengan geotagging GPS akurat.' },
      { status: 'diverifikasi', title: 'Laporan Diverifikasi Valid', time: '2026-10-12T09:05:00', actor: 'Admin Dispatcher', note: 'Data lokasi dan foto bukti valid memenuhi kriteria darurat.' },
      { status: 'didisposisi', title: 'Didisposisikan ke Dinas PUPR', time: '2026-10-12T09:15:00', actor: 'Admin Dispatcher', note: 'Diteruskan ke Unit Reaksi Cepat Jalan.' },
      { status: 'diproses', title: 'Petugas Memulai Perbaikan', time: '2026-10-12T13:30:00', actor: 'Agus Pratama (Tim PU)', note: 'Material aspal dan alat berat pemadat telah tiba di lokasi.' },
      { status: 'selesai', title: 'Pekerjaan Selesai & Ditutup', time: '2026-10-13T16:45:00', actor: 'Agus Pratama (Tim PU)', note: 'Pengaspalan tuntas dengan bukti foto penyelesaian terlampir.' }
    ],
    createdAt: '2026-10-12T08:30:00'
  },
  {
    id: 'LAP-2026-002',
    title: 'Tumpukan Sampah Liar Menggunung & Menimbulkan Bau Busuk',
    description: 'Lahan kosong di pinggir jalan raya dijadikan tempat pembuangan sampah liar oleh oknum tidak bertanggung jawab. Sampah menutupi separuh trotoar dan menebar bau menyengat hingga ke pemukiman.',
    category: 'sampah',
    status: 'diproses',
    priority: 'Sedang',
    isAnonymous: true,
    reporter: {
      name: 'Warga Terverifikasi (Anonim)',
      nik: '3273************',
      email: 'warga.peduli@rahasia.com',
      phone: '0813********'
    },
    location: {
      address: 'Jl. Rinjani Samping Pasar Baru, Kelurahan Cempaka Putih',
      lat: -6.1852,
      lng: 106.8710,
      accuracy: '12 meter (Akurasi Tinggi)'
    },
    photos: {
      before: 'https://images.unsplash.com/photo-1605600659873-d808a13e4d2a?w=800&auto=format&fit=crop&q=80',
      after: null
    },
    disposition: {
      departmentId: 'dinas-lh',
      departmentName: 'Dinas Lingkungan Hidup & Kebersihan (DLHK)',
      dispatcherName: 'Hendra Wijaya (Admin Dispatcher)',
      dispatchedAt: '2026-10-13T10:00:00',
      slaHours: 24,
      slaDeadline: '2026-10-14T10:00:00',
      notes: 'Kerahkan armada dump truck dan petugas kebersihan untuk mengangkut tumpukan sampah serta pasang spanduk larangan membuang sampah.'
    },
    resolution: null,
    rating: null,
    timeline: [
      { status: 'menunggu', title: 'Laporan Diterima Sistem', time: '2026-10-13T09:20:00', actor: 'Warga Anonim', note: 'Identitas pelapor disamarkan untuk perlindungan privasi.' },
      { status: 'diverifikasi', title: 'Laporan Terverifikasi', time: '2026-10-13T09:45:00', actor: 'Admin Dispatcher', note: 'Laporan tervalidasi dan bukan duplikat.' },
      { status: 'didisposisi', title: 'Didisposisi ke Dinas Lingkungan Hidup', time: '2026-10-13T10:00:00', actor: 'Admin Dispatcher', note: 'Prioritas Sedang, batas SLA 24 jam.' },
      { status: 'diproses', title: 'Armada Truk Menuju Lokasi', time: '2026-10-14T08:15:00', actor: 'Tim DLHK (Bambang dkk)', note: 'Tim sedang mengeruk dan menaikkan tumpukan sampah ke dalam truk armroll.' }
    ],
    createdAt: '2026-10-13T09:20:00'
  },
  {
    id: 'LAP-2026-003',
    title: 'Lampu Penerangan Jalan Umum (PJU) Mati Sepanjang 300 Meter',
    description: 'Empat tiang lampu penerangan jalan di jalur padat malam mati total sejak 3 hari lalu. Lokasi menjadi gelap gulita dan rawan tindak kejahatan serta kecelakaan.',
    category: 'penerangan',
    status: 'didisposisi',
    priority: 'Tinggi',
    isAnonymous: false,
    reporter: {
      name: 'Siti Aminah',
      nik: '3201998877660004',
      email: 'siti.aminah@gmail.com',
      phone: '085712348899'
    },
    location: {
      address: 'Jl. Merpati Ujung No. 12, Kelurahan Gandaria',
      lat: -6.2415,
      lng: 106.7925,
      accuracy: '6 meter (Akurasi Sangat Tinggi)'
    },
    photos: {
      before: 'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?w=800&auto=format&fit=crop&q=80',
      after: null
    },
    disposition: {
      departmentId: 'dishub',
      departmentName: 'Dinas Perhubungan (Dishub)',
      dispatcherName: 'Hendra Wijaya (Admin Dispatcher)',
      dispatchedAt: '2026-10-14T07:30:00',
      slaHours: 36,
      slaDeadline: '2026-10-15T19:30:00',
      notes: 'Pemeriksaan panel kabel distribusi dan penggantian bohlam LED PJU 90 Watt.'
    },
    resolution: null,
    rating: null,
    timeline: [
      { status: 'menunggu', title: 'Laporan Diterima', time: '2026-10-14T06:40:00', actor: 'Siti Aminah', note: 'Dilaporkan pagi hari beserta koordinat presisi.' },
      { status: 'diverifikasi', title: 'Laporan Disetujui', time: '2026-10-14T07:15:00', actor: 'Admin Dispatcher', note: 'Terdata dalam zona pemeliharaan Dishub Subsektor Barat.' },
      { status: 'didisposisi', title: 'Disposisi Terkirim ke Dishub', time: '2026-10-14T07:30:00', actor: 'Admin Dispatcher', note: 'Menunggu regu teknisi Dishub memulai pengerjaan.' }
    ],
    createdAt: '2026-10-14T06:40:00'
  },
  {
    id: 'LAP-2026-004',
    title: 'Saluran Drainase Tersumbat Sampah Plastik Menimbulkan Genangan',
    description: 'Gorong-gorong di depan pertokoan tersumbat oleh sampah plastik dan sedimen lumpur. Saat hujan 30 menit saja air meluap hingga merendam trotoar setinggi 20 cm.',
    category: 'drainase',
    status: 'menunggu',
    priority: 'Sedang',
    isAnonymous: false,
    reporter: {
      name: 'Rudi Hartono',
      nik: '3201554433220002',
      email: 'rudi.hartono@yahoo.com',
      phone: '081809090909'
    },
    location: {
      address: 'Jl. Ahmad Yani No. 88, Kelurahan Sukamaju',
      lat: -6.2255,
      lng: 106.8620,
      accuracy: '15 meter'
    },
    photos: {
      before: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=800&auto=format&fit=crop&q=80',
      after: null
    },
    disposition: null,
    resolution: null,
    rating: null,
    timeline: [
      { status: 'menunggu', title: 'Laporan Masuk', time: '2026-10-14T11:00:00', actor: 'Rudi Hartono', note: 'Menunggu review dan triase dari Admin Dispatcher Pusat.' }
    ],
    createdAt: '2026-10-14T11:00:00'
  },
  {
    id: 'LAP-2026-005',
    title: 'Laporan Pengaduan Parkir Liar dan Trotoar Diserobot PKL',
    description: 'Trotoar pedestrian di depan stasiun dipenuhi motor yang parkir sembarangan dan gerobak pedagang sehingga pejalan kaki terpaksa berjalan di bahu jalan raya yang ramai.',
    category: 'keamanan',
    status: 'menunggu',
    priority: 'Tinggi',
    isAnonymous: true,
    reporter: {
      name: 'Warga Terverifikasi (Anonim)',
      nik: '3201************',
      email: 'anonim123@secure.id',
      phone: '0821********'
    },
    location: {
      address: 'Kawasan Stasiun Depan Pintu Timur, Jl. Veteran',
      lat: -6.1702,
      lng: 106.8285,
      accuracy: '10 meter'
    },
    photos: {
      before: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80',
      after: null
    },
    disposition: null,
    resolution: null,
    rating: null,
    timeline: [
      { status: 'menunggu', title: 'Laporan Masuk', time: '2026-10-14T12:15:00', actor: 'Warga Anonim', note: 'Pelapor memilih opsi privasi anonim.' }
    ],
    createdAt: '2026-10-14T12:15:00'
  }
];

export const DEFAULT_USERS = [
  {
    id: 'user-warga-1',
    role: 'warga',
    email: 'budi.santoso@email.com',
    password: 'password123',
    name: 'Budi Santoso',
    nik: '3201123456780001',
    phone: '081298765432',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-admin-1',
    role: 'admin',
    email: 'dispatcher@kotaku.go.id',
    password: 'password123',
    name: 'Hendra Wijaya, S.STP',
    title: 'Admin Dispatcher Pusat (Command Center)',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&auto=format&fit=crop&q=80'
  },
  {
    id: 'user-petugas-1',
    role: 'petugas',
    email: 'petugas.pu@kotaku.go.id',
    password: 'password123',
    name: 'Agus Pratama',
    departmentId: 'dinas-pu',
    departmentName: 'Dinas Pekerjaan Umum & Penataan Ruang (PUPR)',
    title: 'Koordinator Regu Reaksi Cepat',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80'
  }
];

export const CURRENT_USER_PROFILES = {
  warga: DEFAULT_USERS[0],
  admin: DEFAULT_USERS[1],
  petugas: DEFAULT_USERS[2]
};

