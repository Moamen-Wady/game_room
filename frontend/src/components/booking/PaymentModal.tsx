import { useState } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from "@heroui/modal";
import { Button } from "@/components/ui/Button";
import { useBooking } from "@/hooks/useBooking";

export default function PaymentModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { selection, submitBooking } = useBooking();
  const [loading, setLoading] = useState(false);

  const handlePay = async () => {
    setLoading(true);
    try {
      // Mock: In real app, call /reservations first, then /:id/confirm-payment
      await submitBooking(
        selection[0].stationId,
        selection[0].startTime,
        selection[0].endTime,
      );
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} backdrop="blur">
      <ModalContent>
        <ModalHeader>Confirm Payment</ModalHeader>
        <ModalBody>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Simulated payment gateway. 80% success rate.
          </p>
          <p className="font-bold text-xl mt-2">
            {selection.length * 1} Slot(s) Selected
          </p>
        </ModalBody>
        <ModalFooter>
          <Button variant="flat" onPress={onClose}>
            Cancel
          </Button>
          <Button color="primary" isLoading={loading} onPress={handlePay}>
            Pay & Book
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
