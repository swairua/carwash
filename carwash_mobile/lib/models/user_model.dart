import 'package:cloud_firestore/cloud_firestore.dart';

enum UserRole {
  superAdmin,
  tenantAdmin,
  cashier,
  customer
}

class AppUser {
  final String id;
  final String email;
  final String username;
  final UserRole role;
  final String? tenantId;
  final DateTime createdAt;
  final DateTime updatedAt;

  AppUser({
    required this.id,
    required this.email,
    required this.username,
    required this.role,
    this.tenantId,
    required this.createdAt,
    required this.updatedAt,
  });

  factory AppUser.fromMap(Map<String, dynamic> map, String documentId) {
    return AppUser(
      id: documentId,
      email: map['email'] as String,
      username: map['username'] as String,
      role: UserRole.values.firstWhere(
        (e) => e.toString() == 'UserRole.${map['role']}',
        orElse: () => UserRole.customer,
      ),
      tenantId: map['tenantId'] as String?,
      createdAt: (map['createdAt'] as Timestamp).toDate(),
      updatedAt: (map['updatedAt'] as Timestamp).toDate(),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'email': email,
      'username': username,
      'role': role.name,
      'tenantId': tenantId,
      'createdAt': Timestamp.fromDate(createdAt),
      'updatedAt': Timestamp.fromDate(updatedAt),
    };
  }
}

enum VehicleType {
  car,
  motorcycle,
  truck,
  van
}

class Vehicle {
  final String id;
  final String ownerId;
  final String licensePlate;
  final VehicleType type;
  final String make;
  final String model;
  final int? year;
  final DateTime createdAt;

  Vehicle({
    required this.id,
    required this.ownerId,
    required this.licensePlate,
    required this.type,
    required this.make,
    required this.model,
    this.year,
    required this.createdAt,
  });

  factory Vehicle.fromMap(Map<String, dynamic> map, String documentId) {
    return Vehicle(
      id: documentId,
      ownerId: map['ownerId'] as String,
      licensePlate: map['licensePlate'] as String,
      type: VehicleType.values.firstWhere(
        (e) => e.toString() == 'VehicleType.${map['type']}',
        orElse: () => VehicleType.car,
      ),
      make: map['make'] as String,
      model: map['model'] as String,
      year: map['year'] as int?,
      createdAt: (map['createdAt'] as Timestamp).toDate(),
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'ownerId': ownerId,
      'licensePlate': licensePlate,
      'type': type.name,
      'make': make,
      'model': model,
      'year': year,
      'createdAt': Timestamp.fromDate(createdAt),
    };
  }
}

class ServiceRecord {
  final String id;
  final String vehicleId;
  final String serviceType; // wash, detailed, interior, etc.
  final double price;
  final String cashierId;
  final DateTime serviceDate;
  final String notes;

  ServiceRecord({
    required this.id,
    required this.vehicleId,
    required this.serviceType,
    required this.price,
    required this.cashierId,
    required this.serviceDate,
    required this.notes,
  });

  factory ServiceRecord.fromMap(Map<String, dynamic> map, String documentId) {
    return ServiceRecord(
      id: documentId,
      vehicleId: map['vehicleId'] as String,
      serviceType: map['serviceType'] as String,
      price: (map['price'] as num).toDouble(),
      cashierId: map['cashierId'] as String,
      serviceDate: (map['serviceDate'] as Timestamp).toDate(),
      notes: map['notes'] as String? ?? '',
    );
  }

  Map<String, dynamic> toMap() {
    return {
      'vehicleId': vehicleId,
      'serviceType': serviceType,
      'price': price,
      'cashierId': cashierId,
      'serviceDate': Timestamp.fromDate(serviceDate),
      'notes': notes,
    };
  }
}