import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import '../../services/image_service.dart';
import '../utils.dart';

class ImagePickerRow extends StatelessWidget {
  final String? preview;
  final ValueChanged<String?> onPicked;
  const ImagePickerRow({super.key, required this.preview, required this.onPicked});

  Future<void> _pick(bool camera) async {
    final data = await pickCompressedImage(fromCamera: camera);
    if (data != null) onPicked(data);
  }

  @override
  Widget build(BuildContext context) {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Text('Photo', style: TextStyle(fontWeight: FontWeight.w600)),
      const SizedBox(height: 6),
      Wrap(spacing: 8, runSpacing: 8, children: [
        OutlinedButton.icon(onPressed: () => _pick(false), icon: const Icon(Icons.folder_open), label: const Text('Choose File')),
        OutlinedButton.icon(onPressed: () => _pick(true), icon: const Icon(Icons.camera_alt), label: const Text('Take Photo')),
        if (preview != null) TextButton(onPressed: () => onPicked(null), child: const Text('Remove')),
      ]),
      if (preview != null) Padding(padding: const EdgeInsets.only(top: 8), child: Image.network(preview!, height: 110, fit: BoxFit.cover)),
      const SizedBox(height: 8),
    ]);
  }
}
