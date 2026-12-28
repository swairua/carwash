import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

class AdminScreen extends StatelessWidget {
  const AdminScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final me = FirebaseAuth.instance.currentUser;
    final myTenant = (me?.email ?? '').endsWith('@carwash.com') &&
            ['carwash@carwash.com', 'carpet@carwash.com'].contains(me?.email)
        ? me?.email?.split('@').first
        : null;
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('users').snapshots(),
      builder: (context, snap) {
        final docs = snap.data?.docs ?? [];
        final isSuper = me?.email == 'admin@carwash.com';
        final visible = docs.where((d) {
          if (isSuper) return true;
          final data = d.data();
          final role = data['role'] ?? 'user';
          final tenantId = (data['tenant'] as Map?)?['id'];
          return d.id == me?.uid ||
              role == 'customer' ||
              role == 'home_owner' ||
              (myTenant != null && tenantId == 'tenant_$myTenant');
        }).toList();
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Users (Firebase)', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            const Card(
              child: ListTile(
                title: Text('Firebase-only'),
                subtitle: Text('Super admin sees all; tenant admins see own account + customers.'),
              ),
            ),
            const SizedBox(height: 8),
            ...visible.map((d) {
              final u = d.data();
              return Card(
                child: ListTile(
                  title: Text(u['email'] ?? d.id),
                  subtitle: Text('Role: ${u['role'] ?? 'user'}'),
                ),
              );
            }),
          ],
        );
      },
    );
  }
}
