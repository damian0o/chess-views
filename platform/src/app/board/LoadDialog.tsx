import { useState } from 'react';
import { Dialog, DialogTrigger, Heading, Label, Modal, ModalOverlay, TextArea, TextField } from 'react-aria-components';
import { useApp } from '../appStore';
import { useT } from '../i18n';
import { Button } from '../ui/Button';
import { POPUP_BOX, POPUP_OVERLAY } from '../ui/popup';
import type { MessageKey } from '@core/i18n/index';

/**
 * "Wczytaj": paste a FEN, a PGN or a lichess link; the error stays in the dialog, the position stays as it was.
 * The overlay is as tall as the visible viewport and keeps the dialog at the top on phones: iOS opens the
 * keyboard over the page without shrinking it, so a bottom-pinned dialog would hide behind the keyboard.
 */
export function LoadDialog() {
  const t = useT();
  return (
    <DialogTrigger>
      <Button tone="secondary">{t('load')}</Button>
      <LoadModal />
    </DialogTrigger>
  );
}

/** The dialog itself: inside a DialogTrigger, or opened from elsewhere with `isOpen` (the board's ⋯ menu). */
export function LoadModal({ isOpen, onOpenChange }: { isOpen?: boolean; onOpenChange?: (open: boolean) => void } = {}) {
  const t = useT();
  const load = useApp((s) => s.loadBoardText);
  const [text, setText] = useState('');
  const [error, setError] = useState<MessageKey | null>(null);
  const [busy, setBusy] = useState(false);
  const controlled = isOpen !== undefined ? { isOpen, onOpenChange: (o: boolean) => { if (o) setError(null); onOpenChange?.(o); } } : {};
  return (
      <ModalOverlay isDismissable className={POPUP_OVERLAY} {...controlled}>
        <Modal className={`w-full max-w-lg ${POPUP_BOX}`}>
          <Dialog className="flex flex-col gap-3 outline-none">
            {({ close }) => (
              <>
                <Heading slot="title" className="text-xl font-black">{t('load')}</Heading>
                <TextField value={text} onChange={setText} className="flex flex-col gap-1">
                  <Label className="font-bold">{t('loadPrompt')}</Label>
                  <TextArea rows={5} className="rounded-control bg-surface p-3 font-mono text-sm ring-2 ring-ink/15" />
                </TextField>
                {error && <p role="alert" className="font-bold text-bad">{t(error)}</p>}
                <div className="flex gap-3">
                  <Button isDisabled={busy || !text.trim()} onPress={async () => {
                    setBusy(true);
                    const e = await load(text);
                    setBusy(false);
                    if (e) setError(e); else { setText(''); close(); }
                  }}>{busy ? t('loadLichessGame') : t('load')}</Button>
                  <Button tone="quiet" onPress={close}>{t('close')}</Button>
                </div>
              </>
            )}
          </Dialog>
        </Modal>
      </ModalOverlay>
  );
}
