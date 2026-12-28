import 'dart:convert';
import 'package:image_picker/image_picker.dart';
import 'package:image/image.dart' as img;

/// Picks an image from camera or gallery, compresses to JPEG and returns a data URI
/// suitable for storing in Firestore (same format as the web app).
Future<String?> pickCompressedImage({required bool fromCamera}) async {
  try {
    final picker = ImagePicker();
    final XFile? x = await picker.pickImage(
      source: fromCamera ? ImageSource.camera : ImageSource.gallery,
      maxWidth: 1024,
      maxHeight: 1024,
      imageQuality: 72,
    );
    if (x == null) return null;
    final bytes = await x.readAsBytes();
    final decoded = img.decodeImage(bytes);
    if (decoded == null) return null;
    final jpg = img.encodeJpg(decoded, quality: 72);
    return 'data:image/jpeg;base64,${base64Encode(jpg)}';
  } catch (e) {
    return null;
  }
}
