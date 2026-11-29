import { useState } from 'react';
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import type { MessageKey } from '@core/i18n/index';
import { useApp, useAppStore } from '../appStore';
import { useT } from '../i18n';
import { Button } from '../ui/Button';
import { Toggle } from '../ui/Toggle';
import { POPUP_BOX, POPUP_OVERLAY } from '../ui/popup';
import { LoadModal } from './LoadDialog';

/**
 * The board's ⋯ menu in the top bar: load a position, copy its link, print it, letters for pieces. Each item
 * says what it does, so none is a mystery button at the bottom of the screen.
 */
export function BoardMenu({ onCopy, onPrint }: { onCopy: () => void; onPrint: () => void }) {
  const t = useT();
  const store = useAppStore();
  const player = useApp((s) => s.player);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const item = (label: MessageKey, hint: MessageKey, act: () => void) => (
    <Button tone="quiet" aria-label={t(label)} className="w-full flex-col !items-start text-left" onPress={act}>
      <span className="font-black">{t(label)}</span>
      <span className="text-sm font-normal text-ink-soft">{t(hint)}</span>
    </Button>
  );
  return (
    <>
      <Button tone="quiet" aria-label={t('boardMenu')} className="shrink-0 px-3 text-xl" onPress={() => setOpen(true)}>⋯</Button>
      <ModalOverlay isOpen={open} onOpenChange={setOpen} isDismissable className={POPUP_OVERLAY}>
        <Modal className={`w-full max-w-md ${POPUP_BOX}`}>
          <Dialog className="flex flex-col gap-2 outline-none">
            <Heading slot="title" className="text-xl font-black">{t('boardMenu')}</Heading>
            {item('load', 'loadHint', () => { setOpen(false); setLoading(true); })}
            {item('copyLink', 'copyLinkHint', () => { setOpen(false); onCopy(); })}
            {item('print', 'printHint', () => { setOpen(false); onPrint(); })}
            <Toggle isSelected={player?.pieceStyle === 'letters'} onChange={(on) => void store.getState().updatePlayer({ pieceStyle: on ? 'letters' : 'images' })}>{t('letters')}</Toggle>
            <div><Button onPress={() => setOpen(false)}>{t('close')}</Button></div>
          </Dialog>
        </Modal>
      </ModalOverlay>
      <LoadModal isOpen={loading} onOpenChange={setLoading} />
    </>
  );
}
