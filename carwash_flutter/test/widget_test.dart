import 'package:flutter_test/flutter_test.dart';
import 'package:carwash_flutter/main.dart';

void main() {
  testWidgets('App loads', (WidgetTester tester) async {
    await tester.pumpWidget(const CarWashApp());
    expect(find.textContaining('CarWash'), findsWidgets);
  });
}
