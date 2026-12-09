"""
Training & Evaluation Script for SiLapor Warga Machine Learning Models
1. Multiple Linear Regression (OLS via Normal Equation) -> Predicts Resolution Time (hours)
2. Multinomial Naive Bayes (Text Classification) -> Predicts Category & Urgency from complaint text
Outputs:
- dataset_pengaduan.csv (structured dataset of 240 public complaint records)
- trained_models.json (exact weights, vocabulary, log-priors, and test evaluation metrics)
"""

import csv
import json
import math
import os
import random
import re

random.seed(42)

CATEGORIES = ['infrastruktur', 'sampah', 'penerangan', 'drainase', 'keamanan']
PRIORITIES = {'Rendah': 1, 'Sedang': 2, 'Tinggi': 3, 'Darurat': 4}

TEMPLATES = {
    'infrastruktur': [
        ("Jalan berlubang dalam di dekat pertigaan", "Aspal jalan ambles berlubang besar membahayakan pengendara motor dan mobil", "Tinggi"),
        ("Trotoar retak dan paving lepas", "Paving blok trotoar pecah berantakan membuat pejalan kaki tersandung", "Sedang"),
        ("Jembatan penyeberangan berkarat dan goyang", "Besi pegangan jembatan mulai keropos dan lantai berlubang perlu perbaikan", "Darurat"),
        ("Aspal mengelupas di jalur utama", "Lapisan aspal rusak sepanjang lima puluh meter dan berdebu", "Sedang"),
        ("Pembatas jalan roboh tertabrak", "Separator beton di tengah jalan miring menghalangi lalu lintas", "Tinggi"),
        ("Jalan kampung retak ringan", "Permukaan jalan paving bergelombang sedikit di depan balai warga", "Rendah"),
    ],
    'sampah': [
        ("Tumpukan sampah liar di pinggir jalan", "Sampah rumah tangga menumpuk bau busuk dan mengundang lalat di tepi jalan", "Tinggi"),
        ("Kontainer sampah penuh tidak diangkut", "Bak sampah TPS meluber ke badan jalan karena belum diangkut truk", "Tinggi"),
        ("Sampah plastik menyumbat selokan taman", "Banyak plastik dan botol bekas berserakan di area taman kota", "Sedang"),
        ("Sisa ranting pohon menumpuk di trotoar", "Bekas tebangan ranting belum dibersihkan petugas kebersihan", "Rendah"),
        ("Pembuangan limbah rumah tangga sembarangan", "Warga membuang sampah sembarangan di lahan kosong dekat pasar", "Sedang"),
        ("Bangkai dan sampah organik membusuk", "Bau menyengat mengganggu warga sekitar dan sekolah dasar", "Darurat"),
    ],
    'penerangan': [
        ("Lampu penerangan jalan umum mati total", "Sepanjang jalan gelap gulita saat malam hari rawan kecelakaan dan kejahatan", "Tinggi"),
        ("Kabel tiang listrik menjuntai rendah", "Kabel lampu jalan terkelupas hampir menyentuh tanah sangat berbahaya", "Darurat"),
        ("Lampu taman berkedip tidak stabil", "Penerangan taman redup dan sering padam pada malam hari", "Sedang"),
        ("Tiang lampu jalan miring hampir roboh", "Tiang PJU penyok dan miring berisiko menimpa pengguna jalan", "Darurat"),
        ("Lampu jalan redup tertutup dahan", "Cahaya lampu penerangan terhalang ranting pohon rimbun", "Rendah"),
        ("Panel box PJU terbuka tanpa kunci", "Kotak panel listrik lampu jalan terbuka saat hujan rawan korsleting", "Tinggi"),
    ],
    'drainase': [
        ("Saluran air mampet menyebabkan banjir", "Got tersumbat lumpur dan sampah sehingga air meluap menggenangi jalan", "Darurat"),
        ("Penutup gorong-gorong hilang dan jebol", "Lubang drainase terbuka lebar tanpa penutup besi membahayakan pejalan kaki", "Tinggi"),
        ("Genangan air setinggi betis setelah hujan", "Air hujan tidak mengalir lancar ke sungai akibat sedimentasi parit", "Tinggi"),
        ("Selokan dangkal berbau tidak sedap", "Aliran air got terhenti dan menimbulkan genangan hitam di depan ruko", "Sedang"),
        ("Tanggul sungai kecil retak rembes", "Dinding penahan air drainase mulai retak saat debit air naik", "Darurat"),
        ("Saluran air perlu pengerukan rutin", "Endapan pasir mulai menumpuk di dasar selokan perumahan", "Rendah"),
    ],
    'keamanan': [
        ("Rambu lalu lintas tertutup dan rusak", "Papan rambu dilarang parkir roboh sehingga pengendara sering melanggar", "Sedang"),
        ("Cermin cembung tikungan jalan pecah", "Kaca pengawas persimpangan retak tidak terlihat dari arah berlawanan", "Tinggi"),
        ("Pagar pengaman sekolah rusak", "Pagar besi pembatas jalan di depan sekolah patah membahayakan siswa", "Tinggi"),
        ("Keributan dan parkir liar menutup akses", "Kendaraan parkir sembarangan di tikungan menghambat ambulans dan warga", "Sedang"),
        ("Pos keamanan lingkungan butuh perbaikan", "Atap pos ronda bocor dan lampu pos padam saat malam", "Rendah"),
        ("Bangunan liar menutup jarak pandang persimpangan", "Lapak liar di sudut jalan membuat titik buta rawan tabrakan", "Tinggi"),
    ],
}

# Ground-truth underlying physics + noise for realistic Indonesian municipal response times (hours)
CATEGORY_BASE_HOURS = {
    'infrastruktur': 16.0,  # Jalan/aspal butuh alat & material (sekitar 12-30 jam)
    'sampah': 4.0,          # Truk pengangkut sampah harian (sekitar 3-9 jam)
    'penerangan': 2.5,      # Regu teknis listrik / PJU respon cepat (sekitar 2-6 jam)
    'drainase': 6.0,        # Pembersihan/penyedotan saluran air (sekitar 4-12 jam)
    'keamanan': 2.5,        # Patroli & penanganan ketertiban (sekitar 2-6 jam)
}


def tokenize(text):
    text = text.lower()
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    stopwords = {'di', 'dan', 'yang', 'ke', 'dari', 'pada', 'untuk', 'dengan', 'ini', 'itu', 'dan', 'atau', 'karena', 'sehingga', 'saat'}
    return [t for t in text.split() if len(t) > 2 and t not in stopwords]


EXTRA_NOISE_WORDS = [
    "mohon segera ditindaklanjuti",
    "lokasi dekat sekolah dan permukiman",
    "warga sekitar sudah resah sejak kemarin",
    "tolong petugas dinas terkait cek lapangan",
    "kondisi makin parah saat sore hari",
    "akses jalan warga terganggu cukup lama",
    "sudah dilaporkan sebelumnya ke RT",
    "rawan bahaya bagi anak-anak dan lansia",
]


def generate_dataset(n_samples=240):
    rows = []
    for i in range(n_samples):
        cat = CATEGORIES[i % len(CATEGORIES)]
        title_base, desc_base, default_prio = random.choice(TEMPLATES[cat])
        extra = random.choice(EXTRA_NOISE_WORDS)
        # Inject slight cross-category mention in 6% of samples for realistic noisy text
        if random.random() < 0.06:
            other_cat = random.choice([c for c in CATEGORIES if c != cat])
            extra += f" dekat area {other_cat}"
        desc_text = f"{desc_base}. {extra}"
        prio_label = default_prio
        if random.random() < 0.2:
            prio_label = random.choice(list(PRIORITIES.keys()))
        prio_num = PRIORITIES[prio_label]

        workload = random.randint(1, 25)           # Active tickets in assigned department
        distance_km = round(random.uniform(0.5, 18.0), 2)
        is_weekend = 1 if random.random() < 0.28 else 0
        photo_count = random.randint(1, 3)

        # True duration relationship (hours)
        # Higher priority -> faster escalation (-0.8h per priority level above 1),
        # higher workload -> +0.45h per active ticket, distance -> +0.35h per km, weekend -> +1.8h
        base = CATEGORY_BASE_HOURS[cat]
        duration_hours = (
            base
            - 0.8 * (prio_num - 1)
            + 0.45 * workload
            + 0.35 * distance_km
            + 1.8 * is_weekend
            - 0.25 * (photo_count - 1)
            + random.gauss(0, 0.9)
        )
        duration_hours = round(max(1.0, duration_hours), 2)

        rows.append({
            'id': f'HIST-{i + 1:04d}',
            'category': cat,
            'priority_label': prio_label,
            'priority_num': prio_num,
            'workload': workload,
            'distance_km': distance_km,
            'is_weekend': is_weekend,
            'photo_count': photo_count,
            'title': title_base,
            'description': desc_text,
            'actual_duration_hours': duration_hours,
        })
    return rows


def row_to_features(row):
    # Feature vector: [1 (bias), is_infra, is_sampah, is_penerangan, is_drainase, priority_num, workload, distance_km, is_weekend]
    # Note: 'keamanan' is the reference category to avoid multicollinearity
    cat = row['category']
    return [
        1.0,
        1.0 if cat == 'infrastruktur' else 0.0,
        1.0 if cat == 'sampah' else 0.0,
        1.0 if cat == 'penerangan' else 0.0,
        1.0 if cat == 'drainase' else 0.0,
        float(row['priority_num']),
        float(row['workload']),
        float(row['distance_km']),
        float(row['is_weekend']),
    ]


FEATURE_NAMES = [
    'intercept',
    'cat_infrastruktur',
    'cat_sampah',
    'cat_penerangan',
    'cat_drainase',
    'priority_num',
    'workload',
    'distance_km',
    'is_weekend',
]


def solve_linear_system(A, b):
    """Gauss-Jordan elimination with partial pivoting."""
    n = len(b)
    M = [A[i][:] + [b[i]] for i in range(n)]
    for col in range(n):
        pivot = max(range(col, n), key=lambda r: abs(M[r][col]))
        M[col], M[pivot] = M[pivot], M[col]
        if abs(M[col][col]) < 1e-12:
            raise ValueError("Singular matrix")
        div = M[col][col]
        for j in range(col, n + 1):
            M[col][j] /= div
        for r in range(n):
            if r != col:
                factor = M[r][col]
                for j in range(col, n + 1):
                    M[r][j] -= factor * M[col][j]
    return [M[i][n] for i in range(n)]


def fit_ridge_ols(X, y, l2=1e-4):
    """Fits Multiple Linear Regression via Normal Equation (X^T X + l2*I) beta = X^T y."""
    m = len(X[0])
    XtX = [[0.0] * m for _ in range(m)]
    Xty = [0.0] * m
    for row, target in zip(X, y):
        for i in range(m):
            Xty[i] += row[i] * target
            for j in range(m):
                XtX[i][j] += row[i] * row[j]
    for i in range(1, m):
        XtX[i][i] += l2
    return solve_linear_system(XtX, Xty)


def predict_ols(beta, x):
    return sum(b * xi for b, xi in zip(beta, x))


def evaluate_regression(beta, X_test, y_test):
    preds = [max(2.0, predict_ols(beta, x)) for x in X_test]
    n = len(y_test)
    mae = sum(abs(y - yh) for y, yh in zip(y_test, preds)) / n
    rmse = math.sqrt(sum((y - yh) ** 2 for y, yh in zip(y_test, preds)) / n)
    mean_y = sum(y_test) / n
    ss_tot = sum((y - mean_y) ** 2 for y in y_test)
    ss_res = sum((y - yh) ** 2 for y, yh in zip(y_test, preds))
    r2 = 1.0 - (ss_res / ss_tot) if ss_tot > 0 else 0.0
    return {
        'mae_hours': round(mae, 3),
        'rmse_hours': round(rmse, 3),
        'r2_score': round(r2, 4),
    }


def fit_naive_bayes(train_rows):
    """Fits Multinomial Naive Bayes classifier on title + description tokens."""
    vocab = set()
    class_counts = {c: 0 for c in CATEGORIES}
    word_counts = {c: {} for c in CATEGORIES}
    total_words_in_class = {c: 0 for c in CATEGORIES}

    for row in train_rows:
        c = row['category']
        class_counts[c] += 1
        tokens = tokenize(f"{row['title']} {row['description']}")
        for tok in tokens:
            vocab.add(tok)
            word_counts[c][tok] = word_counts[c].get(tok, 0) + 1
            total_words_in_class[c] += 1

    vocab_list = sorted(vocab)
    V = len(vocab_list)
    total_docs = len(train_rows)

    log_priors = {c: math.log(class_counts[c] / total_docs) for c in CATEGORIES}
    # Laplace smoothing (alpha = 1.0)
    log_likelihoods = {c: {} for c in CATEGORIES}
    default_log_prob = {}
    for c in CATEGORIES:
        denom = total_words_in_class[c] + V
        default_log_prob[c] = math.log(1.0 / denom)
        for word in vocab_list:
            count = word_counts[c].get(word, 0)
            log_likelihoods[c][word] = math.log((count + 1.0) / denom)

    return {
        'classes': CATEGORIES,
        'vocab_size': V,
        'log_priors': log_priors,
        'default_log_prob': default_log_prob,
        'log_likelihoods': log_likelihoods,
    }


def predict_naive_bayes(model, text):
    tokens = tokenize(text)
    scores = {}
    for c in model['classes']:
        s = model['log_priors'][c]
        for tok in tokens:
            s += model['log_likelihoods'][c].get(tok, model['default_log_prob'][c])
        scores[c] = s
    best_class = max(scores, key=scores.get)
    # Softmax probabilities
    max_s = max(scores.values())
    exps = {c: math.exp(scores[c] - max_s) for c in scores}
    sum_exps = sum(exps.values())
    probs = {c: round(exps[c] / sum_exps, 4) for c in scores}
    return best_class, probs


def evaluate_naive_bayes(model, test_rows):
    correct = 0
    for row in test_rows:
        pred, _ = predict_naive_bayes(model, f"{row['title']} {row['description']}")
        if pred == row['category']:
            correct += 1
    return {
        'accuracy': round(correct / len(test_rows), 4),
        'correct': correct,
        'total_test': len(test_rows),
    }


def main():
    out_dir = os.path.dirname(os.path.abspath(__file__))
    rows = generate_dataset(240)
    random.shuffle(rows)

    split_idx = int(len(rows) * 0.8)  # 80% train (192), 20% test (48)
    train_rows = rows[:split_idx]
    test_rows = rows[split_idx:]

    # Save dataset CSV
    csv_path = os.path.join(out_dir, 'dataset_pengaduan.csv')
    fieldnames = list(rows[0].keys())
    with open(csv_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    # 1. Train & Evaluate Multiple Linear Regression
    X_train = [row_to_features(r) for r in train_rows]
    y_train = [r['actual_duration_hours'] for r in train_rows]
    X_test = [row_to_features(r) for r in test_rows]
    y_test = [r['actual_duration_hours'] for r in test_rows]

    beta = fit_ridge_ols(X_train, y_train)
    reg_metrics = evaluate_regression(beta, X_test, y_test)
    coefficients = {name: round(val, 4) for name, val in zip(FEATURE_NAMES, beta)}

    # 2. Train & Evaluate Multinomial Naive Bayes
    nb_model = fit_naive_bayes(train_rows)
    nb_metrics = evaluate_naive_bayes(nb_model, test_rows)

    artifact = {
        'project': 'SiLapor Warga',
        'dataset_info': {
            'total_samples': len(rows),
            'train_samples': len(train_rows),
            'test_samples': len(test_rows),
            'split_ratio': '80/20',
        },
        'regression_model': {
            'algorithm': 'Multiple Linear Regression (Ridge-Regularized OLS)',
            'target': 'actual_duration_hours',
            'coefficients': coefficients,
            'metrics': reg_metrics,
        },
        'classification_model': {
            'algorithm': 'Multinomial Naive Bayes (Laplace Smoothing)',
            'target': 'category',
            'metrics': nb_metrics,
            'model_params': nb_model,
        },
    }

    json_path = os.path.join(out_dir, 'trained_models.json')
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(artifact, f, indent=2)

    print("=== SiLapor ML Training Summary ===")
    print(f"Dataset saved: {csv_path} ({len(rows)} rows)")
    print(f"Regression MAE: {reg_metrics['mae_hours']}h | RMSE: {reg_metrics['rmse_hours']}h | R2: {reg_metrics['r2_score']}")
    print(f"Coefficients: {coefficients}")
    print(f"Naive Bayes Accuracy: {nb_metrics['accuracy']*100:.2f}% ({nb_metrics['correct']}/{nb_metrics['total_test']})")
    print(f"Artifact saved: {json_path}")


if __name__ == '__main__':
    main()
