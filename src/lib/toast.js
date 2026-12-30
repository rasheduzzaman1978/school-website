import { toast } from "react-toastify";

const base = {
  position: "top-right",
  autoClose: 4000,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
};

export const toastSuccess = (message) => toast.success(message, base);
export const toastError = (message) => toast.error(message, base);
export const toastInfo = (message) => toast.info(message, base);
