import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

class CarpetJobsScreen extends StatelessWidget {
  const CarpetJobsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('carpetJobs').snapshots(),
      builder: (context, snap) {
        final docs = snap.data?.docs ?? [];
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Carpet Jobs', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            if (docs.isEmpty)
              const Card(child: ListTile(title: Text('No carpet jobs yet')))
            else
              ...docs.map((d) {
                final j = d.data();
                return Card(
                  child: ListTile(
                    leading: j['image'] != null
                        ? Image.network(j['image'], width: 56, height: 56, fit: BoxFit.cover)
                        : const Icon(Icons.cleaning_services),
                    title: Text('${j['carpetType'] ?? 'Carpet'} - ${j['ownerName'] ?? ''}'),
                    subtitle: Text(
                      '${j['areaSqm'] ?? 0} m2 - ${j['distanceKm'] ?? 0} km - ${j['status'] ?? ''}\nTotal Ksh ${(j['totalFee'] ?? 0).toString()}',
                    ),
                    trailing: DropdownButton<String>(
                      value: j['status'] ?? 'requested',
                      items: ['requested', 'picked_up', 'ready', 'completed', 'cancelled']
                          .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                          .toList(),
                      onChanged: (v) {
                        FirebaseFirestore.instance.collection('carpetJobs').doc(d.id).update({
                          'status': v,
                          'updatedAt': DateTime.now().toIso8601String(),
                        });
                      },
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
