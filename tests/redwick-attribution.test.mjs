import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attributionFromLocation, normalizeAttribution } from '../lib/redwick/attribution.mjs';

test('UTM campaigns override referral sources and are normalized', () => {
  assert.deepEqual(attributionFromLocation(
    '?utm_source=YouTube&utm_medium=Social&utm_campaign=GoldPulse+Launch',
    'https://www.instagram.com/profile?private=value'
  ), {source:'youtube',medium:'social',campaign:'goldpulse-launch'});
});

test('referral attribution stores a recognized channel without the full URL', () => {
  assert.deepEqual(attributionFromLocation('', 'https://youtu.be/video?private=value'),
    {source:'youtube',medium:'referral',campaign:''});
  assert.deepEqual(attributionFromLocation('', 'https://unknown.example/path?email=a@example.invalid'),
    {source:'referral',medium:'referral',campaign:''});
});

test('campaign fields reject contact information, URLs and oversized identifiers', () => {
  assert.deepEqual(normalizeAttribution({
    source:'a@example.invalid', medium:'https://example.invalid', campaign:'a'.repeat(65)
  }), {source:'direct',medium:'none',campaign:''});
});
