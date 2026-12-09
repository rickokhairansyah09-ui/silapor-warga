class ReportLocation {
  final String address;
  final double lat;
  final double lng;
  final String accuracy;

  ReportLocation({
    required this.address,
    required this.lat,
    required this.lng,
    required this.accuracy,
  });

  factory ReportLocation.fromJson(Map<String, dynamic> json) {
    return ReportLocation(
      address: json['address'] ?? '',
      lat: (json['lat'] as num?)?.toDouble() ?? -6.2088,
      lng: (json['lng'] as num?)?.toDouble() ?? 106.8456,
      accuracy: json['accuracy'] ?? '12 meter',
    );
  }

  Map<String, dynamic> toJson() => {
    'address': address,
    'lat': lat,
    'lng': lng,
    'accuracy': accuracy,
  };
}

class ReportPhotos {
  final String? before;
  final String? after;

  ReportPhotos({this.before, this.after});

  factory ReportPhotos.fromJson(Map<String, dynamic> json) {
    return ReportPhotos(
      before: json['before'],
      after: json['after'],
    );
  }

  Map<String, dynamic> toJson() => {
    'before': before,
    'after': after,
  };
}

class ReportDisposition {
  final String departmentId;
  final String departmentName;
  final String dispatcherName;
  final String dispatchedAt;
  final int slaHours;
  final String slaDeadline;
  final String notes;

  ReportDisposition({
    required this.departmentId,
    required this.departmentName,
    required this.dispatcherName,
    required this.dispatchedAt,
    required this.slaHours,
    required this.slaDeadline,
    required this.notes,
  });

  factory ReportDisposition.fromJson(Map<String, dynamic> json) {
    return ReportDisposition(
      departmentId: json['departmentId'] ?? '',
      departmentName: json['departmentName'] ?? '',
      dispatcherName: json['dispatcherName'] ?? '',
      dispatchedAt: json['dispatchedAt'] ?? '',
      slaHours: json['slaHours'] ?? 24,
      slaDeadline: json['slaDeadline'] ?? '',
      notes: json['notes'] ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
    'departmentId': departmentId,
    'departmentName': departmentName,
    'dispatcherName': dispatcherName,
    'dispatchedAt': dispatchedAt,
    'slaHours': slaHours,
    'slaDeadline': slaDeadline,
    'notes': notes,
  };
}

class ReportResolution {
  final String officerName;
  final String completedAt;
  final String notes;
  final String proofPhoto;

  ReportResolution({
    required this.officerName,
    required this.completedAt,
    required this.notes,
    required this.proofPhoto,
  });

  factory ReportResolution.fromJson(Map<String, dynamic> json) {
    return ReportResolution(
      officerName: json['officerName'] ?? '',
      completedAt: json['completedAt'] ?? '',
      notes: json['notes'] ?? '',
      proofPhoto: json['proofPhoto'] ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
    'officerName': officerName,
    'completedAt': completedAt,
    'notes': notes,
    'proofPhoto': proofPhoto,
  };
}

class ReportRating {
  final int stars;
  final String feedback;
  final String createdAt;

  ReportRating({
    required this.stars,
    required this.feedback,
    required this.createdAt,
  });

  factory ReportRating.fromJson(Map<String, dynamic> json) {
    return ReportRating(
      stars: json['stars'] ?? 5,
      feedback: json['feedback'] ?? '',
      createdAt: json['createdAt'] ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
    'stars': stars,
    'feedback': feedback,
    'createdAt': createdAt,
  };
}

class TimelineItem {
  final String status;
  final String title;
  final String time;
  final String actor;
  final String note;

  TimelineItem({
    required this.status,
    required this.title,
    required this.time,
    required this.actor,
    required this.note,
  });

  factory TimelineItem.fromJson(Map<String, dynamic> json) {
    return TimelineItem(
      status: json['status'] ?? '',
      title: json['title'] ?? '',
      time: json['time'] ?? '',
      actor: json['actor'] ?? '',
      note: json['note'] ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
    'status': status,
    'title': title,
    'time': time,
    'actor': actor,
    'note': note,
  };
}

class Report {
  final String id;
  final String? userId;
  final String title;
  final String description;
  final String category;
  String status; // 'menunggu', 'diverifikasi', 'didisposisi', 'diproses', 'selesai', 'ditolak'
  final String priority;
  final bool isAnonymous;
  final Map<String, dynamic> reporter;
  final ReportLocation location;
  ReportPhotos photos;
  final String? photoCapturedAt;
  final Map<String, dynamic>? mlPrediction;
  final String? duplicateOf;
  ReportDisposition? disposition;
  ReportResolution? resolution;
  ReportRating? rating;
  List<TimelineItem> timeline;
  final String createdAt;

  Report({
    required this.id,
    this.userId,
    required this.title,
    required this.description,
    required this.category,
    required this.status,
    required this.priority,
    required this.isAnonymous,
    required this.reporter,
    required this.location,
    required this.photos,
    this.photoCapturedAt,
    this.mlPrediction,
    this.duplicateOf,
    this.disposition,
    this.resolution,
    this.rating,
    required this.timeline,
    required this.createdAt,
  });

  factory Report.fromJson(Map<String, dynamic> json) {
    return Report(
      id: json['id'] ?? '',
      userId: json['userId'] ?? json['user_id'],
      title: json['title'] ?? '',
      description: json['description'] ?? '',
      category: json['category'] ?? 'infrastruktur',
      status: json['status'] ?? 'menunggu',
      priority: json['priority'] ?? 'Sedang',
      isAnonymous: json['isAnonymous'] ?? json['is_anonymous'] ?? false,
      reporter: Map<String, dynamic>.from(json['reporter'] ?? {}),
      location: ReportLocation.fromJson(Map<String, dynamic>.from(json['location'] ?? {})),
      photos: ReportPhotos.fromJson(Map<String, dynamic>.from(json['photos'] ?? {})),
      photoCapturedAt: json['photoCapturedAt'] ?? json['photo_captured_at'],
      mlPrediction: json['mlPrediction'] != null
          ? Map<String, dynamic>.from(json['mlPrediction'])
          : (json['ml_prediction'] != null ? Map<String, dynamic>.from(json['ml_prediction']) : null),
      duplicateOf: json['duplicateOf'] ?? json['duplicate_of'],
      disposition: json['disposition'] != null ? ReportDisposition.fromJson(Map<String, dynamic>.from(json['disposition'])) : null,
      resolution: json['resolution'] != null ? ReportResolution.fromJson(Map<String, dynamic>.from(json['resolution'])) : null,
      rating: json['rating'] != null ? ReportRating.fromJson(Map<String, dynamic>.from(json['rating'])) : null,
      timeline: (json['timeline'] as List<dynamic>?)
              ?.map((item) => TimelineItem.fromJson(Map<String, dynamic>.from(item)))
              .toList() ??
          [],
      createdAt: json['createdAt'] ?? json['created_at'] ?? '',
    );
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'userId': userId,
    'title': title,
    'description': description,
    'category': category,
    'status': status,
    'priority': priority,
    'isAnonymous': isAnonymous,
    'reporter': reporter,
    'location': location.toJson(),
    'photos': photos.toJson(),
    'photoCapturedAt': photoCapturedAt,
    'mlPrediction': mlPrediction,
    'duplicateOf': duplicateOf,
    'disposition': disposition?.toJson(),
    'resolution': resolution?.toJson(),
    'rating': rating?.toJson(),
    'timeline': timeline.map((t) => t.toJson()).toList(),
    'createdAt': createdAt,
  };

  Map<String, dynamic> toSupabaseRow(String? authUserId) => {
    'id': id,
    'user_id': authUserId ?? userId,
    'title': title,
    'description': description,
    'category': category,
    'status': status,
    'priority': priority,
    'is_anonymous': isAnonymous,
    'reporter': reporter,
    'location': location.toJson(),
    'photos': photos.toJson(),
    'photo_captured_at': photoCapturedAt,
    'ml_prediction': mlPrediction,
    'duplicate_of': duplicateOf,
    'disposition': disposition?.toJson(),
    'resolution': resolution?.toJson(),
    'rating': rating?.toJson(),
    'timeline': timeline.map((t) => t.toJson()).toList(),
    'created_at': createdAt.isNotEmpty ? createdAt : DateTime.now().toIso8601String(),
    'updated_at': DateTime.now().toIso8601String(),
  };
}
