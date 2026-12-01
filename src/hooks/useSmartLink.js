import { useNavigate } from 'react-router-dom';

export function useSmartLink() {
  const navigate = useNavigate();
  return (href) => {
    if (!href) return;
    if (/^https?:\/\//i.test(href) || href.startsWith('mailto:') || href.startsWith('tel:')) {
      window.open(href, '_blank', 'noopener,noreferrer');
      return;
    }
    navigate(href);
  };
}
