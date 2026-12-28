import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import '../widgets/image_picker_row.dart';

class VehiclesScreen extends StatefulWidget {
  const VehiclesScreen({super.key});
  @override
  State<VehiclesScreen> createState() => _VehiclesScreenState();
}

class _VehiclesScreenState extends State<VehiclesScreen> {
  final modelCtrl = TextEditingController();
  final plateCtrl = TextEditingController();
  String? image;

  Future<void> addVehicle() async {
    if (plateCtrl.text.trim().isEmpty) return;
    final id = FirebaseFirestore.instance.collection('_').doc().id;
    final docRef = FirebaseFirestore.instance.collection('appState').doc('carwash');
    await FirebaseFirestore.instance.runTransaction((tx) async {
      final snap = await tx.get(docRef);
      final vehicles = Map<String, dynamic>.from((snap.data() ?? {})['vehicles'] ?? {});
      vehicles[id] = {
        'id': id,
        'plate': plateCtrl.text.trim(),
        'model': modelCtrl.text.trim(),
        'image': image,
        'lastWash': DateFormat('yyyy-MM-dd').format(DateTime.now()),
      };
      tx.set(docRef, {'vehicles': vehicles}, SetOptions(merge: true));
    });
    plateCtrl.clear();
    modelCtrl.clear();
    image = null;
  }

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<DocumentSnapshot<Map<String, dynamic>>>(
      stream: FirebaseFirestore.instance.collection('appState').doc('carwash').snapshots(),
      builder: (context, snap) {
        final vehicles = Map<String, dynamic>.from(snap.data?.data()?['vehicles'] ?? {})
            .values
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
        return ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Vehicles', style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(children: [
                  TextField(controller: modelCtrl, decoration: const InputDecoration(labelText: 'Model')),
                  TextField(controller: plateCtrl, decoration: const InputDecoration(labelText: 'Number Plate')),
                  const SizedBox(height: 8),
                  ImagePickerRow(preview: image, onPicked: (v) => setState(() => image = v)),
                  FilledButton(onPressed: addVehicle, child: const Text('Add Vehicle')),
                ]),
              ),
            ),
            const SizedBox(height: 12),
            if (vehicles.isEmpty)
              const Card(child: ListTile(title: Text('No vehicles yet')))
            else
              ...vehicles.map((v) => Card(
                    child: ListTile(
                      leading: v['image'] != null
                          ? Image.network(v['image'], width: 56, height: 56, fit: BoxFit.cover)
                          : const Icon(Icons.directions_car),
                      title: Text('${v['plate'] ?? ''} - ${v['model'] ?? ''}'),
                      subtitle: Text(
                        '${v['service'] ?? ''} - ${v['lastWash'] ?? ''}\nKsh ${(v['payment'] ?? 0).toString()} (${v['paymentMethod'] ?? 'Cash'})',
                      ),
                    ),
                  )),
          ],
        );
      },
    );
  }
}
