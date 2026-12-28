import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

class CarpetMyScreen extends StatelessWidget {
  const CarpetMyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final uid = FirebaseAuth.instance.currentUser?.uid;
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('carpetJobs').where('ownerUid', isEqualTo: uid).snapshots(),
      builder: (context, snap) {
        final docs = snap.data?.docs ?? [];
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('My Carpets', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            if (docs.isEmpty)
              const Card(child: ListTile(title: Text('No carpet bookings yet.')))
            else
              ...docs.map((d) {
                final j = d.data();
                return Card(
                  child: ListTile(
                    leading: j['image'] != null
                        ? Image.network(j['image'], width: 56, height: 56, fit: BoxFit.cover)
                        : const Icon(Icons.cleaning_services),
                    title: Text('${j['carpetType'] ?? 'Carpet'} (${j['status'] ?? ''})'),
                    subtitle: Text(
                      '${j['areaSqm'] ?? 0} m2 - Distance ${j['distanceKm'] ?? 0} km\nTotal Ksh ${(j['totalFee'] ?? 0).toString()}',
                    ),
                  ),
                );
              }),
          ],
        );
      },
    );
  }
}
