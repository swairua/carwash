import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import '../services/image_service.dart';
import '../utils.dart';
class DashboardScreen extends StatelessWidget { const DashboardScreen({super.key}); @override Widget build(BuildContext context) {
  final today = DateFormat('yyyy-MM-dd').format(DateTime.now());
  return StreamBuilder<DocumentSnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(), builder:(context, snap) {
    final data = snap.data?.data() ?? {};
    final vehicles = Map<String,dynamic>.from(data['vehicles'] ?? {});
    final txs = List<Map<String,dynamic>>.from((data['cashflow']?['transactions'] ?? []).map((e)=>Map<String,dynamic>.from(e)));
    final todayTx = txs.where((t)=>t['date']==today);
    final income = todayTx.where((t)=>t['type']=='income').fold<double>(0,(s,t)=>s + (t['amount'] as num? ?? 0).toDouble());
    final expense = todayTx.where((t)=>t['type']=='expense').fold<double>(0,(s,t)=>s + (t['amount'] as num? ?? 0).toDouble());
    return ListView(padding: const EdgeInsets.all(16), children: [
      Text('Dashboard ($today)', style: Theme.of(context).textTheme.headlineSmall), const SizedBox(height: 12),
      Wrap(spacing: 12, runSpacing: 12, children: [_stat('Vehicles','${vehicles.length}'), _stat('Income','Ksh ${income.toStringAsFixed(2)}'), _stat('Expenses','Ksh ${expense.toStringAsFixed(2)}'), _stat('Net','Ksh ${(income-expense).toStringAsFixed(2)}')]),
      const SizedBox(height: 16), const Card(child: ListTile(leading: Icon(Icons.cloud_done), title: Text('Firebase connected'), subtitle: Text('Shared with web app.'))),
    ]);
  });
}
static Widget _stat(String label, String value) => SizedBox(width: 170, child: Card(child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(label, style: const TextStyle(color: Colors.grey)), const SizedBox(height: 6), Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold))]))));

}
