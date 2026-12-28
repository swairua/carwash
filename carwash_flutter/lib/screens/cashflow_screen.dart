import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

class CashflowScreen extends StatelessWidget {
  const CashflowScreen({super.key});

  static Widget _mini(String label, String value) => SizedBox(
        width: 170,
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(color: Colors.grey)),
                const SizedBox(height: 6),
                Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              ],
            ),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<DocumentSnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(),
      builder: (context, snap) {
        final txs = List<Map<String, dynamic>>.from(
          (snap.data?.data()?['cashflow']?['transactions'] ?? []).map((e) => Map<String, dynamic>.from(e)),
        ).reversed.toList();
        final income = txs.where((t) => t['type'] == 'income').fold<double>(0, (s, t) => s + (t['amount'] as num? ?? 0).toDouble());
        final expense = txs.where((t) => t['type'] == 'expense').fold<double>(0, (s, t) => s + (t['amount'] as num? ?? 0).toDouble());
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Cash-Flow', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: [
                _mini('Income', 'Ksh ${income.toStringAsFixed(2)}'),
                _mini('Expenses', 'Ksh ${expense.toStringAsFixed(2)}'),
                _mini('Net', 'Ksh ${(income - expense).toStringAsFixed(2)}'),
              ],
            ),
            const SizedBox(height: 12),
            ...txs.map((t) => Card(
                  child: ListTile(
                    leading: Icon(
                      t['type'] == 'income' ? Icons.arrow_downward : Icons.arrow_upward,
                      color: t['type'] == 'income' ? Colors.green : Colors.red,
                    ),
                    title: Text('${t['description'] ?? ''}'),
                    subtitle: Text('${t['date'] ?? ''} | ${t['paymentMethod'] ?? ''} ${t['paymentReference'] ?? ''}'),
                    trailing: Text(
                      'Ksh ${(t['amount'] ?? 0).toString()}',
                      style: TextStyle(color: t['type'] == 'income' ? Colors.green : Colors.red, fontWeight: FontWeight.bold),
                    ),
                  ),
                )),
          ],
        );
      },
    );
  }
}
