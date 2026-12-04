'use client';

import React from 'react';
import type { ScannedItem } from '../../_data/types';
import { DeleteBookDialog } from '../book/DeleteBookDialog';

interface ScanDeleteDialogProps {
  item: ScannedItem | null;
  isSaved?: boolean;
  isDeleting?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * 読取済みリストの削除確認ダイアログ
 */
export function ScanDeleteDialog({
  item,
  isSaved = false,
  isDeleting = false,
  error,
  onCancel,
  onConfirm,
}: ScanDeleteDialogProps) {
  return (
    <DeleteBookDialog
      title={item?.title ?? null}
      subtitle={item?.statusText}
      heading="スキャン履歴から削除しますか？"
      description={
        isSaved
          ? 'この本はすでにコレクションへ保存されているため、マイコレクションからも削除されます。'
          : 'この本を読取済みリストから取り除きます。'
      }
      isDeleting={isDeleting}
      error={error}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}
