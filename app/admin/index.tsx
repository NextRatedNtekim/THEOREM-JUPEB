import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Alert, ActivityIndicator, RefreshControl } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FileText, Upload, Trash2, Eye, EyeOff, X } from 'lucide-react-native';
import { GlassBackground } from '../../components/ui/GlassBackground';
import { GlassSurface } from '../../components/ui/GlassSurface';
import { TextField } from '../../components/ui/TextField';
import { PrimaryButton } from '../../components/ui/PrimaryButton';
import { GlassColors } from '../../constants/glass-colors';
import { useTheme } from '../../store/ThemeContext';
import {
  listDocuments,
  uploadDocument,
  setDocumentPublished,
  deleteDocument,
  type UploadProgress,
} from '../../lib/documents';
import type { DocumentRow, DocumentType } from '../../lib/database.types';

const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'past_question', label: 'Past Question' },
  { value: 'study_note', label: 'Study Note' },
  { value: 'course_outline', label: 'Course Outline' },
  { value: 'other', label: 'Other' },
];

const UPLOAD_STAGE_LABEL: Record<UploadProgress, string> = {
  'requesting-url': 'Preparing upload…',
  uploading: 'Uploading file…',
  'saving-record': 'Saving…',
  done: 'Done',
};

export default function AdminDocumentsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setListError(null);
    try {
      setDocuments(await listDocuments());
    } catch {
      setListError('Could not load documents.');
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleTogglePublish = async (doc: DocumentRow) => {
    const next = !doc.is_published;
    setDocuments((prev) => prev.map((d) => (d.id === doc.id ? { ...d, is_published: next } : d)));
    try {
      await setDocumentPublished(doc.id, next);
    } catch {
      setDocuments((prev) => prev.map((d) => (d.id === doc.id ? { ...d, is_published: doc.is_published } : d)));
      Alert.alert('Error', 'Could not update publish status.');
    }
  };

  const handleDelete = (doc: DocumentRow) => {
    Alert.alert('Delete document', `Remove "${doc.title}"? This can't be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const previous = documents;
          setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
          try {
            await deleteDocument(doc.id);
          } catch {
            setDocuments(previous);
            Alert.alert('Error', 'Could not delete this document.');
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.offWhite }]}>
      <GlassBackground />
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <Text style={[styles.h1, { color: colors.ink }]}>Documents</Text>
        <Pressable style={[styles.addBtn, { backgroundColor: colors.lime }]} onPress={() => setFormOpen(true)}>
          <Upload size={15} color="#173404" strokeWidth={2.5} />
          <Text style={styles.addBtnLabel}>Upload</Text>
        </Pressable>
      </View>

      {formOpen && <UploadForm onClose={() => setFormOpen(false)} onUploaded={() => { setFormOpen(false); load(); }} />}

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {loading ? (
          <ActivityIndicator size="small" color={colors.forest1} style={{ marginTop: 40 }} />
        ) : listError ? (
          <Text style={styles.errorText}>{listError}</Text>
        ) : documents.length === 0 ? (
          <View style={styles.emptyState}>
            <FileText size={28} color={colors.inkSoft} strokeWidth={1.5} style={{ opacity: 0.4 }} />
            <Text style={[styles.emptyTitle, { color: colors.ink }]}>No documents yet</Text>
            <Text style={[styles.emptyBody, { color: colors.inkSoft }]}>Tap Upload to add your first past question, note, or outline.</Text>
          </View>
        ) : (
          documents.map((doc) => (
            <GlassSurface key={doc.id} borderRadius={16} style={{ marginBottom: 10 }}>
              <View style={styles.docRow}>
                <View style={[styles.docIcon, { backgroundColor: 'rgba(110,154,44,0.2)' }]}>
                  <FileText size={16} color={colors.forest1} strokeWidth={2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.docTitle, { color: colors.ink }]} numberOfLines={1}>{doc.title}</Text>
                  <Text style={[styles.docMeta, { color: colors.inkSoft }]} numberOfLines={1}>
                    {DOCUMENT_TYPES.find((t) => t.value === doc.document_type)?.label ?? doc.document_type}
                    {doc.subject_id ? ` · ${doc.subject_id}` : ''} · {doc.is_published ? 'Published' : 'Draft'}
                  </Text>
                </View>
                <Pressable style={styles.iconBtn} onPress={() => handleTogglePublish(doc)}>
                  {doc.is_published ? (
                    <Eye size={16} color={colors.forest1} strokeWidth={2} />
                  ) : (
                    <EyeOff size={16} color={colors.inkSoft} strokeWidth={2} opacity={0.5} />
                  )}
                </Pressable>
                <Pressable style={styles.iconBtn} onPress={() => handleDelete(doc)}>
                  <Trash2 size={16} color="#E24B4A" strokeWidth={2} />
                </Pressable>
              </View>
            </GlassSurface>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function UploadForm({ onClose, onUploaded }: { onClose: () => void; onUploaded: () => void }) {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [documentType, setDocumentType] = useState<DocumentType>('past_question');
  const [pickedFile, setPickedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [stage, setStage] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets[0]) return;
    setPickedFile(result.assets[0]);
    if (!title) setTitle(result.assets[0].name.replace(/\.[^/.]+$/, ''));
  };

  const handleUpload = async () => {
    if (!pickedFile) {
      setError('Pick a file first.');
      return;
    }
    if (!title.trim()) {
      setError('Give the document a title.');
      return;
    }
    setError(null);
    try {
      await uploadDocument(
        {
          fileUri: pickedFile.uri,
          fileName: pickedFile.name,
          mimeType: pickedFile.mimeType ?? 'application/octet-stream',
          fileSizeBytes: pickedFile.size ?? null,
          title: title.trim(),
          description: description.trim() || null,
          subjectId: subjectId.trim() || null,
          topicId: topicId.trim() || null,
          documentType,
        },
        setStage
      );
      onUploaded();
    } catch (err: any) {
      setError(err?.message ?? 'Upload failed. Please try again.');
      setStage(null);
    }
  };

  const uploading = stage !== null && stage !== 'done';

  return (
    <View style={styles.formOverlay}>
      <GlassSurface borderRadius={22} tint="strong" style={{ margin: 20 }}>
        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
          <View style={styles.formHeader}>
            <Text style={[styles.formTitle, { color: colors.ink }]}>Upload document</Text>
            <Pressable onPress={onClose} disabled={uploading}>
              <X size={18} color={colors.inkSoft} strokeWidth={2} />
            </Pressable>
          </View>

          <Pressable style={[styles.filePicker, { borderColor: colors.glassBorder }]} onPress={handlePickFile} disabled={uploading}>
            <FileText size={16} color={colors.forest1} strokeWidth={2} />
            <Text style={[styles.filePickerLabel, { color: colors.ink }]} numberOfLines={1}>
              {pickedFile ? pickedFile.name : 'Choose a file (PDF, image, Word doc)'}
            </Text>
          </Pressable>

          <TextField label="Title" value={title} onChangeText={setTitle} editable={!uploading} />
          <TextField label="Description (optional)" value={description} onChangeText={setDescription} editable={!uploading} multiline />
          <TextField label="Subject ID (optional)" placeholder="e.g. biology" value={subjectId} onChangeText={setSubjectId} editable={!uploading} autoCapitalize="none" />
          <TextField label="Topic ID (optional)" placeholder="e.g. nutrition" value={topicId} onChangeText={setTopicId} editable={!uploading} autoCapitalize="none" />

          <Text style={[styles.fieldLabel, { color: colors.ink }]}>Document type</Text>
          <View style={styles.typeRow}>
            {DOCUMENT_TYPES.map(({ value, label }) => {
              const selected = documentType === value;
              return (
                <Pressable
                  key={value}
                  style={[styles.typeChip, { borderColor: colors.glassBorder }, selected && { backgroundColor: colors.lime, borderColor: colors.lime }]}
                  onPress={() => setDocumentType(value)}
                  disabled={uploading}
                >
                  <Text style={[styles.typeChipLabel, { color: selected ? '#173404' : colors.inkSoft }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <PrimaryButton
            label={uploading ? UPLOAD_STAGE_LABEL[stage!] : 'Upload'}
            onPress={handleUpload}
            loading={uploading}
            style={{ marginTop: 8 }}
          />
          <Text style={[styles.formNote, { color: colors.inkSoft }]}>
            New uploads start as drafts — tap the eye icon on the list to publish once you've checked it.
          </Text>
        </ScrollView>
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14 },
  h1: { fontSize: 22, fontFamily: 'Manrope_800ExtraBold' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14 },
  addBtnLabel: { fontSize: 12.5, fontFamily: 'Manrope_800ExtraBold', color: '#173404' },
  content: { paddingHorizontal: 20, paddingBottom: 60 },
  errorText: { fontSize: 12, fontFamily: 'Manrope_600SemiBold', color: '#E5484D', marginBottom: 8 },
  emptyState: { alignItems: 'center', paddingTop: 60, gap: 8, paddingHorizontal: 30 },
  emptyTitle: { fontSize: 15, fontFamily: 'Manrope_800ExtraBold' },
  emptyBody: { fontSize: 12.5, fontFamily: 'Manrope_600SemiBold', textAlign: 'center', opacity: 0.6, lineHeight: 18 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  docIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  docTitle: { fontSize: 13, fontFamily: 'Manrope_800ExtraBold' },
  docMeta: { fontSize: 10.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, marginTop: 1 },
  iconBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  formOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center' },
  formContent: { padding: 20, maxHeight: 560 },
  formHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  formTitle: { fontSize: 17, fontFamily: 'Manrope_800ExtraBold' },
  filePicker: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 14, padding: 14, marginBottom: 16 },
  filePickerLabel: { flex: 1, fontSize: 12.5, fontFamily: 'Manrope_700Bold' },
  fieldLabel: { fontSize: 12, fontFamily: 'Manrope_700Bold', marginBottom: 8 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  typeChipLabel: { fontSize: 11.5, fontFamily: 'Manrope_800ExtraBold' },
  formNote: { fontSize: 10.5, fontFamily: 'Manrope_600SemiBold', opacity: 0.6, textAlign: 'center', marginTop: 10, lineHeight: 15 },
});
