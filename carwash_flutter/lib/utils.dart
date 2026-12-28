import 'package:cloud_firestore/cloud_firestore.dart';

String normalizeEmail(String input) {
  final raw = input.trim().toLowerCase();
  if (raw.contains('@')) return raw;
  if (raw == 'admin') return 'admin@carwash.com';
  if (raw == 'cashier') return 'cashier@carwash.com';
  if (raw == 'homeowner' || raw == 'home_owner' || raw == 'customer') return 'homeowner@carwash.com';
  if (raw == 'carwash' || raw == 'carwashadmin') return 'carwash@carwash.com';
  if (raw == 'carpet' || raw == 'carpetadmin') return 'carpet@carwash.com';
  return '$raw@carwash.com';
}

String roleForEmail(String email) {
  if (email == 'admin@carwash.com') return 'super_admin';
  if (email == 'cashier@carwash.com') return 'cashier';
  if (email == 'homeowner@carwash.com') return 'customer';
  if (email == 'carwash@carwash.com' || email == 'carpet@carwash.com') return 'admin';
  return 'user';
}

String? moduleForEmail(String email) {
  if (email == 'carwash@carwash.com') return 'carwash';
  if (email == 'carpet@carwash.com') return 'carpet';
  return null;
}

Map<String, String>? tenantForEmail(String email) {
  if (email == 'carwash@carwash.com') return {'id': 'tenant_carwash', 'name': 'Car Wash Tenant'};
  if (email == 'carpet@carwash.com') return {'id': 'tenant_carpet', 'name': 'Carpet Tenant'};
  return null;
}

Future<void> logHistory(String col, Map<String, dynamic> data) async {
  try {
    await FirebaseFirestore.instance.collection(col).add(data);
  } catch (_) {}
}
