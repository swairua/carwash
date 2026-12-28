import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import '../widgets/image_picker_row.dart';

class ReportsScreen extends StatefulWidget {
  const ReportsScreen({super.key});
  @override
  State<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends State<ReportsScreen> {
  final noteCtrl = TextEditingController();
  String? vehicleId;
  String? image;
  String msg = '';

  Future<void> addReport() async {
    if (vehicleId == null) {
      setState(() => msg = 'Select a vehicle');
      return;
    }
    final docRef = FirebaseFirestore.instance.collection('appState').doc('carwash');
    await FirebaseFirestore.instance.runTransaction((tx) async {
      final snap = await tx.get(docRef);
      final reports = Map<String, dynamic>.from((snap.data() ?? {})['imagesReports'] ?? {});
      reports[FirebaseFirestore.instance.collection('_').doc().id] = {
        'vehicleId': vehicleId,
        'note': noteCtrl.text.trim(),
        'imageBase64': image,
        'capturedAt': DateFormat('yyyy-MM-dd HH:mm').format(DateTime.now()),
      };
      tx.set(docRef, {'imagesReports': reports}, SetOptions(merge: true));
    });
    noteCtrl.clear();
    image = null;
    setState(() => msg = 'Report added');
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<DocumentSnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(),
      builder: (context, snap) {
        final data = snap.data?.data() ?? {};
        final vehicles = Map<String, dynamic>.from(data['vehicles'] ?? {})
            .values
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
        final reports = Map<String, dynamic>.from(data['imagesReports'] ?? {})
            .values
            .map((e) => Map<String, dynamic>.from(e))
            .toList()
            .reversed
            .toList();
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Image Reports', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(children: [
                  DropdownButtonFormField<String>(
                    value: vehicleId,
                    items: vehicles
                        .map((v) => DropdownMenuItem(
                              value: v['id'].toString(),
                              child: Text('${v['plate'] ?? ''} ${v['model'] ?? ''}'),
                            ))
                        .toList(),
                    onChanged: (v) => setState(() => vehicleId = v),
                    decoration: const InputDecoration(labelText: 'Vehicle', border: OutlineInputBorder()),
                  ),
                  const SizedBox(height: 8),
                  TextField(
                    controller: noteCtrl,
                    decoration: const InputDecoration(labelText: 'Note', border: OutlineInputBorder()),
                  ),
                  const SizedBox(height: 8),
                  ImagePickerRow(preview: image, onPicked: (v) => setState(() => image = v)),
                  FilledButton(onPressed: addReport, child: const Text('Add Report')),
                  if (msg.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text(msg, style: const TextStyle(color: Colors.green)),
                    ),
                ]),
              ),
            ),
            const SizedBox(height: 12),
            if (reports.isEmpty)
              const Card(child: ListTile(title: Text('No reports yet')))
            else
              ...reports.map((r) => Card(
                    child: ListTile(
                      leading: r['imageBase64'] != null
                          ? Image.network(r['imageBase64'], width: 56, height: 56, fit: BoxFit.cover)
                          : const Icon(Icons.image),
                      title: Text('${r['note'] ?? 'Report'}'),
                      subtitle: Text('${r['capturedAt'] ?? ''}'),
                    ),
                  )),
          ],
        );
      },
    );
  }
}
