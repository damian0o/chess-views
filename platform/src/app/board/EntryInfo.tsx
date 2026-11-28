import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { useT } from '../i18n';
import { Button } from '../ui/Button';

/** ⓘ in the top bar: a library board's name and note in a popup. The screen opens it once on start, since the note often sets the task. */
export function EntryInfo({ name, note, isOpen, onOpenChange }: { name: string; note: string; isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useT();
  return (
    <>
      <Button tone="quiet" aria-label={t('aboutBoard')} onPress={() => onOpenChange(true)}>ⓘ</Button>
      <ModalOverlay isOpen={isOpen} onOpenChange={onOpenChange} isDismissable className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-4 sm:items-center">
        <Modal className="w-full max-w-md rounded-card bg-card p-5 shadow-card">
          <Dialog className="flex flex-col gap-3 outline-none">
            <Heading slot="title" className="text-xl font-black">{name}</Heading>
            <p>{note}</p>
            <div><Button onPress={() => onOpenChange(false)}>{t('close')}</Button></div>
          </Dialog>
        </Modal>
      </ModalOverlay>
    </>
  );
}
