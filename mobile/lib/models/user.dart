class User {
  final String id;
  final String name;
  final String email;
  final String role; // 'warga', 'admin', 'petugas'
  final String? nik;
  final String? phone;
  final String? departmentId;
  final String? departmentName;
  final String? avatar;

  User({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.nik,
    this.phone,
    this.departmentId,
    this.departmentName,
    this.avatar,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      email: json['email'] ?? '',
      role: json['role'] ?? 'warga',
      nik: json['nik'],
      phone: json['phone'],
      departmentId: json['departmentId'],
      departmentName: json['departmentName'],
      avatar: json['avatar'],
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'email': email,
      'role': role,
      'nik': nik,
      'phone': phone,
      'departmentId': departmentId,
      'departmentName': departmentName,
      'avatar': avatar,
    };
  }
}
