import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import { formatDate } from '@/utils/format';
import { useNotify } from '@/hooks/useNotify';

// Reset copied state whenever the dialog opens or the link changes.
export default function CopyLinkDialog(props) {
  const { open, link } = props;

  return <CopyLinkDialogContent key={`${open ? 'open' : 'closed'}:${link ?? ''}`} {...props} />;
}

function CopyLinkDialogContent({ open, title, link, expiresAt, onClose }) {
  const [copied, setCopied] = useState(false);
  const notify = useNotify();

  const copy = async () => {
    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
      notify.error('Could not copy the link. Please select and copy it manually.');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: 3,
          overflow: 'hidden',
        },
      }}
    >
      <DialogTitle
        sx={{
          px: 3,
          pt: 2.5,
          pb: 1.5,
          fontSize: 18,
          fontWeight: 700,
        }}
      >
        {title}
      </DialogTitle>

      <DialogContent sx={{ px: 3, py: 1 }}>
        <Alert
          severity="info"
          sx={{
            mb: 2.5,
            borderRadius: 2,
            alignItems: 'flex-start',
            '& .MuiAlert-message': {
              fontSize: 13,
              lineHeight: 1.6,
            },
          }}
        >
          Send this link to the person. It works once and expires on{' '}
          <strong>{formatDate(expiresAt)}</strong>. It is shown only now; make a new one from the
          user list if it is lost.
        </Alert>

        <TextField
          fullWidth
          label="One-time link"
          value={link ?? ''}
          slotProps={{
            htmlInput: {
              readOnly: true,
              'aria-label': 'One-time invitation or password link',
            },
          }}
          onFocus={(event) => event.target.select()}
          helperText="Select the link to copy it manually if clipboard access is unavailable."
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2.5,
              bgcolor: 'background.default',
              fontSize: 13,
            },
            '& .MuiFormHelperText-root': {
              mx: 0,
              mt: 1,
              fontSize: 11,
            },
          }}
        />

        {copied && (
          <Alert
            severity="success"
            icon={<CheckCircleOutlineRoundedIcon fontSize="inherit" />}
            sx={{
              mt: 2,
              borderRadius: 2,
              fontSize: 13,
            }}
          >
            Link copied successfully. You can now share it with the person.
          </Alert>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: 3,
          py: 2.5,
          gap: 1,
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Button onClick={onClose} color="inherit">
          Close
        </Button>

        <Button
          variant="contained"
          startIcon={copied ? <CheckCircleOutlineRoundedIcon /> : <ContentCopyIcon />}
          onClick={copy}
          disabled={!link}
        >
          {copied ? 'Copied' : 'Copy link'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
