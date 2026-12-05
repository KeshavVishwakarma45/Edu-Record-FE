import { useState } from 'react';
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';

import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import ChevronLeftOutlinedIcon from '@mui/icons-material/ChevronLeftOutlined';
import ChevronRightOutlinedIcon from '@mui/icons-material/ChevronRightOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import NavigateNextOutlinedIcon from '@mui/icons-material/NavigateNextOutlined';

const approvalRecords = [
  {
    id: 1,
    name: 'Aman Verma',
    father: 'Rajesh Verma',
    mother: 'Kiran Verma',
    address: 'Nemawar',
    mobile: '98270 22345',
    enrollment: 'V23R071240044',
    scholar: '1188',
    dob: '22/07/2005',
    category: 'GEN',
    admission: '2023',
    course: 'B.Com',
    examination: '2026, Year III',
    result: 'Passed',
    division: 'First',
    resultDate: 'June 2026',
    reason: 'Course completed',
    feesPaid: 'Nil',
    pendingFees: 'Nil',
    preparedBy: 'SSISM TC Clerk',
    preparedDate: '10/11/2026',
    reference: 'SSISM/TC/2026/B.Com/496',
    serial: '1305',
    waiting: 3,
    departmentCount: 4,
  },
  {
    id: 2,
    name: 'Priya Sharma',
    father: 'Mahesh Sharma',
    mother: 'Sunita Sharma',
    address: 'Dewas',
    mobile: '98765 43210',
    enrollment: 'V23R071240045',
    scholar: '1189',
    dob: '15/03/2005',
    category: 'OBC',
    admission: '2023',
    course: 'BBA',
    examination: '2026, Year III',
    result: 'Passed',
    division: 'First',
    resultDate: 'June 2026',
    reason: 'Higher studies',
    feesPaid: 'Nil',
    pendingFees: 'Nil',
    preparedBy: 'SSISM TC Clerk',
    preparedDate: '10/11/2026',
    reference: 'SSISM/TC/2026/BBA/497',
    serial: '1306',
    waiting: 2,
    departmentCount: 4,
  },
  {
    id: 3,
    name: 'Rahul Patel',
    father: 'Suresh Patel',
    mother: 'Meena Patel',
    address: 'Sonkatch',
    mobile: '98980 12345',
    enrollment: 'V23R071240046',
    scholar: '1190',
    dob: '09/11/2004',
    category: 'GEN',
    admission: '2023',
    course: 'BCA',
    examination: '2026, Year III',
    result: 'Passed',
    division: 'First',
    resultDate: 'June 2026',
    reason: 'Course completed',
    feesPaid: 'Nil',
    pendingFees: 'Nil',
    preparedBy: 'SSISM TC Clerk',
    preparedDate: '10/11/2026',
    reference: 'SSISM/TC/2026/BCA/498',
    serial: '1307',
    waiting: 1,
    departmentCount: 4,
  },
];

function DetailItem({ label, value }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600}>
        {value}
      </Typography>
    </Box>
  );
}

function CheckItem({ children }) {
  return (
    <Box display="flex" alignItems="flex-start" gap={1.2}>
      <CheckCircleOutlineOutlinedIcon color="primary" fontSize="small" sx={{ mt: 0.2 }} />
      <Typography variant="body2">{children}</Typography>
    </Box>
  );
}

export default function ApprovalsPage() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [records, setRecords] = useState(approvalRecords);
  const [sendBackOpen, setSendBackOpen] = useState(false);
  const [reason, setReason] = useState('');

  const student = records[currentIndex];

  const handleNext = () => {
    setCurrentIndex((prev) => Math.min(prev + 1, records.length - 1));
  };

  const handlePrevious = () => {
    setCurrentIndex((prev) => Math.max(prev - 1, 0));
  };

  const handleApprove = () => {
    setRecords((prev) =>
      prev.map((record, index) =>
        index === currentIndex ? { ...record, status: 'Approved' } : record,
      ),
    );
  };

  const handleSendBack = () => {
    if (!reason.trim()) return;

    setRecords((prev) =>
      prev.map((record, index) =>
        index === currentIndex
          ? {
              ...record,
              status: 'Sent back',
              sendBackReason: reason.trim(),
            }
          : record,
      ),
    );

    setSendBackOpen(false);
    setReason('');
  };

  const status = student.status || 'Awaiting approval';

  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      {/* Page heading */}
      <Box mb={2.5}>
        <Breadcrumbs separator={<NavigateNextOutlinedIcon fontSize="small" />} sx={{ mb: 1.5 }}>
          <Typography variant="body2" color="primary">
            Approvals
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {student.name}
          </Typography>
        </Breadcrumbs>

        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          gap={2}
        >
          <Box>
            <Box display="flex" alignItems="center" flexWrap="wrap" gap={1.5}>
              <Typography variant="h5" fontWeight={800}>
                Approve transfer certificate
              </Typography>

              <Chip
                label={status}
                size="small"
                color={
                  status === 'Approved' ? 'success' : status === 'Sent back' ? 'warning' : 'default'
                }
              />
            </Box>

            <Typography variant="body2" color="text.secondary" mt={0.7}>
              Prepared by {student.preparedBy} on {student.preparedDate}
              {' · '}
              {student.id} of {approvalRecords.length} waiting
            </Typography>
          </Box>

          <Box display="flex" gap={1}>
            <IconButton
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              aria-label="Previous approval"
              sx={{ border: '1px solid', borderColor: 'divider' }}
            >
              <ChevronLeftOutlinedIcon />
            </IconButton>

            <IconButton
              onClick={handleNext}
              disabled={currentIndex === records.length - 1}
              aria-label="Next approval"
              sx={{ border: '1px solid', borderColor: 'divider' }}
            >
              <ChevronRightOutlinedIcon />
            </IconButton>
          </Box>
        </Box>
      </Box>

      {/* Main content */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            lg: 'minmax(0, 1.6fr) minmax(320px, 1fr)',
          },
          gap: 3,
          alignItems: 'start',
        }}
      >
        {/* Certificate preview */}
        <Box
          sx={{
            backgroundColor: '#fce0e9',
            border: '1px solid #efb5c8',
            p: { xs: 2, sm: 3.5 },
            color: '#27304f',
            fontFamily: 'Georgia, serif',
            minWidth: 0,
          }}
        >
          <Box
            sx={{
              border: '2px solid #35436c',
              p: 1.5,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              mb: 2,
            }}
          >
            <Box
              sx={{
                width: 52,
                height: 52,
                border: '2px solid #35436c',
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
                fontWeight: 800,
                fontSize: 12,
              }}
            >
              SSISM
            </Box>

            <Box>
              <Typography
                sx={{
                  fontFamily: 'Georgia, serif',
                  fontWeight: 800,
                  fontSize: { xs: 13, sm: 17 },
                }}
              >
                SANT SINGAJI INSTITUTE OF SCIENCE & MANAGEMENT
              </Typography>
              <Typography variant="caption">
                Campus: NH-59A, Gram Sandalpur, Tehsil Khategaon, District Dewas (M.P.) 455337
              </Typography>
              <Typography variant="caption" display="block">
                Website: www.ssism.org
              </Typography>
            </Box>
          </Box>

          <Box display="flex" justifyContent="space-between" flexWrap="wrap" gap={1} mb={2}>
            <Typography variant="caption" fontWeight={700}>
              Ref No.: {student.reference}
            </Typography>
            <Typography variant="caption" fontWeight={700}>
              Serial: Given on approval
            </Typography>
            <Typography variant="caption" fontWeight={700}>
              Date: Approval date
            </Typography>
          </Box>

          <Typography
            sx={{
              border: '2px solid #35436c',
              width: 'fit-content',
              mx: 'auto',
              px: 2,
              py: 0.5,
              fontFamily: 'Georgia, serif',
              fontWeight: 800,
              fontSize: 17,
              mb: 2,
            }}
          >
            COLLEGE LEAVING CERTIFICATE
          </Typography>

          <Typography fontWeight={700} mb={1.5}>
            Mr./Ms. {student.name}
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 1.2,
              mb: 2.5,
            }}
          >
            <DetailItem label="Father's name" value={`Mr. ${student.father}`} />
            <DetailItem label="Mother's name" value={`Mrs. ${student.mother}`} />
            <DetailItem label="Address" value={student.address} />
            <DetailItem label="Mobile No." value={student.mobile} />
            <DetailItem label="Vikram Univ. Enrollment No." value={student.enrollment} />
            <DetailItem label="Scholar No." value={student.scholar} />
            <DetailItem label="Date of Birth" value={student.dob} />
            <DetailItem label="Category" value={student.category} />
            <DetailItem label="Date of Admission" value={student.admission} />
            <DetailItem label="Course & Class Admitted" value={student.course} />
            <DetailItem label="Last examination" value={student.examination} />
            <DetailItem label="Result" value={student.result} />
            <DetailItem label="Division" value={student.division} />
            <DetailItem label="Date of Result" value={student.resultDate} />
            <DetailItem label="Reason for leaving" value={student.reason} />
            <DetailItem label="Last fees paid" value={student.feesPaid} />
            <DetailItem label="Pending fees" value={student.pendingFees} />
          </Box>

          <Divider sx={{ borderColor: '#d99bb0', mb: 1.5 }} />

          <Box display="flex" justifyContent="space-between" gap={1} flexWrap="wrap" mb={1}>
            <Typography variant="caption" fontWeight={700}>
              Prepared by
            </Typography>
            <Typography variant="caption" fontWeight={700}>
              Account Dept.
            </Typography>
            <Typography variant="caption" fontWeight={700}>
              Principal/Director
            </Typography>
          </Box>

          <Divider sx={{ borderColor: '#d99bb0', mb: 2 }} />

          <Typography
            sx={{
              border: '2px solid #35436c',
              width: 'fit-content',
              mx: 'auto',
              px: 2,
              py: 0.5,
              fontFamily: 'Georgia, serif',
              fontWeight: 800,
              fontSize: 16,
              mb: 2,
            }}
          >
            CHARACTER CERTIFICATE
          </Typography>

          <Typography
            sx={{
              fontFamily: 'Georgia, serif',
              fontSize: 14,
              lineHeight: 1.9,
              fontWeight: 600,
            }}
          >
            This is to certify that Mr./Ms. {student.name}, son/daughter of Mr. {student.father} and
            Mrs. {student.mother}, was a bonafide student of Sant Singaji Institute of Science and
            Management from {student.admission} to 2026. During his/her stay at the college, his/her
            character and conduct remained Good. We wish him/her all the best for his/her future
            endeavors.
          </Typography>

          <Typography textAlign="right" mt={5} variant="caption" fontWeight={700}>
            Principal/Director
          </Typography>
        </Box>

        {/* Right side */}
        <Box display="flex" flexDirection="column" gap={2}>
          {/* Checks */}
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" fontWeight={800} mb={1.5}>
                Checks
              </Typography>

              <Box display="flex" flexDirection="column" gap={1.2}>
                <CheckItem>All {student.departmentCount} departments cleared</CheckItem>
                <CheckItem>Latest result: Year III, Jun 2026 — Pass</CheckItem>
                <CheckItem>No other active TC for this student</CheckItem>
                <CheckItem>
                  Label is &quot;Vikram Univ. Enrollment No.&quot; (from affiliation)
                </CheckItem>
              </Box>
            </CardContent>
          </Card>

          {/* Numbers */}
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" fontWeight={800} mb={1.5}>
                Numbers on approval
              </Typography>

              <Box display="flex" justifyContent="space-between" gap={1} mb={1}>
                <Typography variant="body2" color="text.secondary">
                  Ref no.
                </Typography>
                <Typography variant="body2" fontWeight={700} textAlign="right">
                  {student.reference}
                </Typography>
              </Box>

              <Box display="flex" justifyContent="space-between" gap={1}>
                <Typography variant="body2" color="text.secondary">
                  Book serial
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {student.serial}
                </Typography>
              </Box>

              <Typography variant="body2" color="text.secondary" mt={1.5}>
                Shown as expected. The final numbers are taken at the moment you approve, so two
                approvals never get the same number.
              </Typography>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card variant="outlined">
            <CardContent>
              <Alert
                icon={<LockOutlinedIcon fontSize="small" />}
                severity="info"
                variant="outlined"
                sx={{ mb: 1.5 }}
              >
                After approval the TC is locked. Any correction later needs a revision with the old
                copy returned.
              </Alert>

              <Button
                fullWidth
                variant="contained"
                size="large"
                disabled={status !== 'Awaiting approval'}
                onClick={handleApprove}
                sx={{ borderRadius: 5, py: 1.2, mb: 1 }}
              >
                {status === 'Approved' ? 'TC Approved' : 'Approve and lock TC'}
              </Button>

              <Button
                fullWidth
                variant="outlined"
                size="large"
                disabled={status !== 'Awaiting approval'}
                onClick={() => setSendBackOpen(true)}
                sx={{ borderRadius: 5, py: 1.1 }}
              >
                Send back to TC clerk
              </Button>

              <Typography variant="caption" color="text.secondary" display="block" mt={1.2}>
                Sending back asks for a reason; the clerk sees it on the application.
              </Typography>

              {student.sendBackReason && (
                <Alert severity="warning" sx={{ mt: 2 }}>
                  Sent back reason: {student.sendBackReason}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Box>
      </Box>

      {/* Send back dialog */}
      <Dialog open={sendBackOpen} onClose={() => setSendBackOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Send back to TC clerk</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Enter the reason for sending {student.name}&apos;s application back.
          </Typography>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Reason for sending back"
            placeholder="Enter reason..."
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
          />
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setSendBackOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSendBack} disabled={!reason.trim()}>
            Send back
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
