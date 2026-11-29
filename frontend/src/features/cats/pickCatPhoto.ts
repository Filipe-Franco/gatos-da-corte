import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

export interface CatPhotoFile {
  uri: string;
  name: string;
  mimeType: 'image/jpeg' | 'image/png';
  file: Blob;
}

export async function pickCatPhoto(): Promise<CatPhotoFile | null> {
  let file: Blob;
  let uri: string;
  let name: string;
  let declaredType: string | undefined;
  if (Platform.OS === 'web') {
    const result = await DocumentPicker.getDocumentAsync({ type: ['image/jpeg', 'image/png'] });
    if (result.canceled) return null;
    const asset = result.assets[0];
    if (!asset?.file) throw new Error('Não foi possível ler a foto selecionada.');
    ({ file: file, uri, name, mimeType: declaredType } = asset);
  } else {
    // File.pickFileAsync preserva a permissão de leitura do arquivo de Downloads no Android.
    const result = await File.pickFileAsync({ mimeTypes: ['image/jpeg', 'image/png'] });
    if (result.canceled) return null;
    file = result.result;
    uri = result.result.uri;
    name = result.result.name;
    declaredType = result.result.type;
  }

  if (file.size > 8 * 1024 * 1024) throw new Error('A foto deve ter até 8 MB.');
  const inferredType = /\.png$/i.test(name) ? 'image/png' : /\.jpe?g$/i.test(name) ? 'image/jpeg' : null;
  const mimeType = declaredType || inferredType;
  if (mimeType !== 'image/jpeg' && mimeType !== 'image/png') throw new Error('Escolha uma foto JPEG ou PNG.');

  return { uri, name: /\.jpe?g$|\.png$/i.test(name) ? name : `foto.${mimeType === 'image/png' ? 'png' : 'jpg'}`, mimeType, file };
}
