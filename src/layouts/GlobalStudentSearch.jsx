import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Autocomplete, Avatar, Box, InputAdornment, TextField, Typography } from '@mui/material';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import { studentsApi } from '@/api/students';

// Global student lookup. It reuses the existing students list endpoint and its `search`
// parameter; results open the existing Student Profile route.
export default function GlobalStudentSearch() {
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const value = query.trim();

    if (value.length < 2) return undefined;

    let active = true;

    const timer = window.setTimeout(async () => {
      setLoading(true);

      try {
        const result = await studentsApi.list({
          page: 1,
          limit: 8,
          search: value,
        });

        if (active) setOptions(result.rows || []);
      } catch {
        if (active) setOptions([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const handleShortcut = (event) => {
      const target = event.target;

      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

      if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !isTyping) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleShortcut);

    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const openStudent = (student) => {
    if (!student?._id) return;

    setQuery('');
    setOptions([]);
    navigate(`/students/${student._id}`);
  };

  return (
    <Autocomplete
      fullWidth
      options={query.trim().length >= 2 ? options : []}
      value={null}
      inputValue={query}
      loading={loading}
      filterOptions={(items) => items}
      getOptionLabel={(student) => student?.name || ''}
      isOptionEqualToValue={(option, value) => option._id === value._id}
      noOptionsText={query.trim().length < 2 ? 'Type at least 2 characters' : 'No students found'}
      loadingText="Searching students…"
      onInputChange={(_, value, reason) => {
        if (reason === 'input' || reason === 'clear') {
          setQuery(value);
          setOptions([]);
          setLoading(value.trim().length >= 2);
        }
      }}
      onChange={(_, student) => openStudent(student)}
      slotProps={{
        paper: {
          elevation: 0,
          sx: {
            mt: 0.75,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            boxShadow: '0 10px 30px rgba(11, 15, 29, 0.10)',
            overflow: 'hidden',
          },
        },
        listbox: {
          sx: {
            p: 0.75,
            '& .MuiAutocomplete-option': {
              minHeight: 60,
              px: 1.25,
              py: 1,
              borderRadius: 2,
              alignItems: 'center',
            },
            '& .MuiAutocomplete-option[aria-selected="true"]': {
              bgcolor: 'action.selected',
            },
            '& .MuiAutocomplete-option.Mui-focused': {
              bgcolor: 'action.hover',
            },
          },
        },
      }}
      renderOption={(props, student) => (
        <Box
          component="li"
          {...props}
          key={student._id}
          sx={{
            gap: 1.25,
            '&:hover .student-avatar': {
              bgcolor: 'secondary.light',
            },
          }}
        >
          <Avatar
            className="student-avatar"
            sx={{
              width: 36,
              height: 36,
              fontSize: 13,
              fontWeight: 700,
              bgcolor: 'secondary.light',
              color: 'primary.dark',
              flexShrink: 0,
            }}
          >
            {(student.name || '?').trim().charAt(0).toUpperCase()}
          </Avatar>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography
              noWrap
              sx={{
                fontSize: 13,
                fontWeight: 600,
                color: 'text.primary',
              }}
            >
              {student.name || 'Unnamed student'}
            </Typography>

            <Typography
              noWrap
              sx={{
                mt: 0.25,
                fontSize: 11,
                color: 'text.secondary',
              }}
            >
              Scholar: {student.scholarNo || '—'} · Enrollment: {student.enrollmentNo || '—'} ·
              Mobile: {student.mobile || '—'}
            </Typography>
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          inputRef={inputRef}
          placeholder="Search students by name, scholar no., enrollment no., or mobile"
          slotProps={{
            ...params.slotProps,
            htmlInput: {
              ...params.slotProps.htmlInput,
              'aria-label': 'Search students by name, scholar number, enrollment number or mobile',
            },
            input: {
              ...params.slotProps.input,
              startAdornment: (
                <>
                  <InputAdornment position="start">
                    <SearchOutlinedIcon
                      sx={{
                        color: 'text.secondary',
                        fontSize: 19,
                      }}
                    />
                  </InputAdornment>
                  {params.slotProps.input.startAdornment}
                </>
              ),
              endAdornment: (
                <>
                  {params.slotProps.input.endAdornment}

                  <InputAdornment position="end">
                    <Box
                      component="kbd"
                      sx={{
                        display: { xs: 'none', md: 'inline-flex' },
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: 23,
                        height: 23,
                        px: 0.75,
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1.5,
                        bgcolor: 'background.default',
                        color: 'text.secondary',
                        fontSize: 11,
                        fontWeight: 600,
                        lineHeight: 1,
                        fontFamily: 'inherit',
                      }}
                    >
                      /
                    </Box>
                  </InputAdornment>
                </>
              ),
            },
          }}
          sx={{
            '& .MuiOutlinedInput-root': {
              minHeight: 40,
              height: 42,
              borderRadius: 2.5,
              bgcolor: 'background.paper',
              fontSize: 13,
              transition: 'box-shadow 150ms ease',
              '& fieldset': {
                borderColor: 'divider',
                borderWidth: 1,
              },
              '&:hover fieldset': {
                borderColor: 'text.secondary',
              },
              '&.Mui-focused': {
                boxShadow: '0 0 0 3px rgba(54, 98, 227, 0.10)',
              },
              '&.Mui-focused fieldset': {
                borderColor: 'primary.main',
                borderWidth: 1,
              },
            },
            '& input::placeholder': {
              color: 'text.secondary',
              opacity: 0.85,
            },
          }}
        />
      )}
    />
  );
}
