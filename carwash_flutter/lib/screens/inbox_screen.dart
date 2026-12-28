import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

class InboxScreen extends StatelessWidget {
  const InboxScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final uid = FirebaseAuth.instance.currentUser?.uid;
    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance
          .collection('carpetInAppNotifications')
          .where('ownerUid', isEqualTo: uid)
          .snapshots(),
      builder: (context, snap) {
        final docs = snap.data?.docs ?? [];
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Inbox', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            if (docs.isEmpty)
              const Card(child: ListTile(title: Text('No notifications yet')))
            else
              ...docs.map((d) {
                final n = d.data();
                return Card(
                  child: ListTile(
                    title: Text(n['title'] ?? 'Notification'),
                    subtitle: Text(n['message'] ?? ''),
                  ),
                );
              }),
          ],
        );
      },
    );
  }
}
