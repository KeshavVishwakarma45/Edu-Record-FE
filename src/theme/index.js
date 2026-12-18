import { createTheme } from '@mui/material/styles';

const COLORS = {
  primary: '#3662E3',
  link: '#2A4DD0',
  navy: '#2741AE',
  sky: '#91D1F8',
  orange: '#E5873C',
  deepOrange: '#DA7134',
  error: '#E5622D',

  background: '#FEFAF6',
  paper: '#FFFFFF',

  text: '#0B0F1D',
  secondaryText: '#4D5562',

  border: '#9DA3AE',
  softBorder: '#E6E8EC',

  softBlue: '#EFF2FD',
  softBlueDark: '#E3E9FB',
  softOrange: '#FBEEE4',

  success: '#23845B',
  softSuccess: '#E8F5EE',
};

export const theme = createTheme({
  palette: {
    mode: 'light',

    primary: {
      main: COLORS.primary,
      dark: COLORS.navy,
      light: COLORS.softBlueDark,
      contrastText: '#FFFFFF',
    },

    secondary: {
      main: COLORS.navy,
      light: COLORS.softBlue,
      contrastText: '#FFFFFF',
    },

    error: {
      main: COLORS.error,
      light: COLORS.softOrange,
    },

    warning: {
      main: COLORS.orange,
      dark: COLORS.deepOrange,
      light: COLORS.softOrange,
    },

    info: {
      main: COLORS.sky,
      light: COLORS.softBlue,
      dark: COLORS.link,
    },

    success: {
      main: COLORS.success,
      light: COLORS.softSuccess,
    },

    background: {
      default: COLORS.background,
      paper: COLORS.paper,
    },

    text: {
      primary: COLORS.text,
      secondary: COLORS.secondaryText,
    },

    divider: COLORS.softBorder,
  },

  shape: {
    borderRadius: 12,
  },

  typography: {
    fontSize: 14,

    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',

    h1: {
      fontFamily: '"Poppins", sans-serif',
      fontSize: '2rem',
      fontWeight: 700,
      lineHeight: 1.3,
      color: COLORS.text,
    },

    h2: {
      fontFamily: '"Poppins", sans-serif',
      fontSize: '1.75rem',
      fontWeight: 700,
      lineHeight: 1.35,
      color: COLORS.text,
    },

    h3: {
      fontFamily: '"Poppins", sans-serif',
      fontSize: '1.5rem',
      fontWeight: 700,
      lineHeight: 1.4,
      color: COLORS.text,
    },

    h4: {
      fontFamily: '"Poppins", sans-serif',
      fontSize: '1.25rem',
      fontWeight: 600,
      lineHeight: 1.4,
      color: COLORS.text,
    },

    h5: {
      fontFamily: '"Poppins", sans-serif',
      fontSize: '1.125rem',
      fontWeight: 600,
      lineHeight: 1.45,
      color: COLORS.text,
    },

    h6: {
      fontFamily: '"Poppins", sans-serif',
      fontSize: '1rem',
      fontWeight: 600,
      lineHeight: 1.5,
      color: COLORS.text,
    },

    body1: {
      fontSize: '0.875rem',
      lineHeight: 1.6,
    },

    body2: {
      fontSize: '0.8125rem',
      lineHeight: 1.55,
    },

    subtitle1: {
      fontSize: '0.9375rem',
      fontWeight: 600,
    },

    subtitle2: {
      fontSize: '0.8125rem',
      fontWeight: 600,
    },

    button: {
      fontSize: '0.875rem',
      fontWeight: 600,
      textTransform: 'none',
    },

    caption: {
      fontSize: '0.75rem',
      lineHeight: 1.5,
    },

    overline: {
      fontSize: '0.6875rem',
      fontWeight: 600,
      letterSpacing: '0.06em',
    },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          scrollBehavior: 'smooth',
        },

        body: {
          backgroundColor: COLORS.background,
          color: COLORS.text,
          fontVariantNumeric: 'tabular-nums',
        },

        '*': {
          boxSizing: 'border-box',
        },

        '::selection': {
          backgroundColor: COLORS.softBlueDark,
          color: COLORS.text,
        },
      },
    },

    MuiAppBar: {
      defaultProps: {
        elevation: 0,
        color: 'inherit',
      },

      styleOverrides: {
        root: {
          backgroundColor: COLORS.paper,
          borderBottom: `1px solid ${COLORS.softBorder}`,
        },
      },
    },

    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },

      styleOverrides: {
        root: {
          minHeight: 40,
          borderRadius: 999,
          padding: '8px 18px',
          fontWeight: 600,
          fontSize: '0.875rem',
          textTransform: 'none',
          transition: 'all 0.2s ease',

          '&.Mui-disabled': {
            opacity: 0.55,
          },
        },

        containedPrimary: {
          backgroundColor: COLORS.primary,

          '&:hover': {
            backgroundColor: COLORS.link,
          },
        },

        outlined: {
          borderColor: COLORS.border,
          color: COLORS.text,

          '&:hover': {
            borderColor: COLORS.primary,
            backgroundColor: COLORS.softBlue,
          },
        },

        text: {
          color: COLORS.link,

          '&:hover': {
            backgroundColor: COLORS.softBlue,
          },
        },

        sizeSmall: {
          minHeight: 32,
          padding: '5px 14px',
          fontSize: '0.8125rem',
        },

        sizeLarge: {
          minHeight: 44,
          padding: '10px 22px',
          fontSize: '0.9375rem',
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,

          '&:hover': {
            backgroundColor: COLORS.softBlue,
          },
        },
      },
    },

    MuiCard: {
      defaultProps: {
        variant: 'outlined',
      },

      styleOverrides: {
        root: {
          borderRadius: 12,
          borderColor: COLORS.softBorder,
          backgroundColor: COLORS.paper,
          boxShadow: '0 1px 3px rgba(11, 15, 29, 0.035)',
        },
      },
    },

    MuiPaper: {
      defaultProps: {
        variant: 'outlined',
      },

      styleOverrides: {
        root: {
          borderColor: COLORS.softBorder,
        },
      },
    },

    MuiTextField: {
      defaultProps: {
        size: 'small',
        fullWidth: true,
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          minHeight: 40,
          borderRadius: 10,
          backgroundColor: COLORS.paper,

          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: COLORS.border,
          },

          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: COLORS.secondaryText,
          },

          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: COLORS.primary,
            borderWidth: 1.5,
          },

          '&.Mui-focused': {
            boxShadow: `0 0 0 3px ${COLORS.softBlue}`,
          },

          '&.Mui-error .MuiOutlinedInput-notchedOutline': {
            borderColor: COLORS.error,
          },
        },

        input: {
          fontSize: '0.875rem',
          padding: '9px 12px',
        },
      },
    },

    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: '0.875rem',
          color: COLORS.secondaryText,

          '&.Mui-focused': {
            color: COLORS.primary,
          },
        },
      },
    },

    MuiFormLabel: {
      styleOverrides: {
        root: {
          fontSize: '0.8125rem',
          fontWeight: 600,
        },
      },
    },

    MuiFormHelperText: {
      styleOverrides: {
        root: {
          fontSize: '0.75rem',
          marginLeft: 2,
        },
      },
    },

    MuiSelect: {
      styleOverrides: {
        select: {
          minHeight: 'unset',
          display: 'flex',
          alignItems: 'center',
        },
      },
    },

    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          marginTop: 4,
          boxShadow: '0 8px 28px rgba(11, 15, 29, 0.10)',
        },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 40,
          fontSize: '0.875rem',
          borderRadius: 8,
          margin: '2px 6px',

          '&.Mui-selected': {
            backgroundColor: COLORS.softBlue,

            '&:hover': {
              backgroundColor: COLORS.softBlueDark,
            },
          },
        },
      },
    },

    MuiTable: {
      defaultProps: {
        size: 'small',
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${COLORS.softBorder}`,
          padding: '12px 16px',
          fontSize: '0.8125rem',
          color: COLORS.text,
        },

        head: {
          fontWeight: 600,
          fontSize: '0.75rem',
          color: COLORS.secondaryText,
          whiteSpace: 'nowrap',
          backgroundColor: '#F8F9FC',
        },
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          height: 48,

          '&:last-child td': {
            borderBottom: 0,
          },
        },

        hover: {
          '&:hover': {
            backgroundColor: '#F8F9FC',
          },
        },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontWeight: 600,
          fontSize: '0.75rem',
        },

        sizeSmall: {
          height: 24,
        },
      },
    },

    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          backgroundColor: COLORS.paper,
          boxShadow: '0 16px 48px rgba(11, 15, 29, 0.14)',
        },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontFamily: '"Poppins", sans-serif',
          fontSize: '1.125rem',
          fontWeight: 600,
          color: COLORS.text,
        },
      },
    },

    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: COLORS.softBorder,
        },
      },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 8,
          fontSize: '0.75rem',
          padding: '7px 10px',
        },
      },
    },

    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          fontSize: '0.8125rem',
        },
      },
    },

    MuiAutocomplete: {
      styleOverrides: {
        paper: {
          marginTop: 4,
          border: `1px solid ${COLORS.softBorder}`,
          borderRadius: 12,
          boxShadow: '0 12px 32px rgba(11, 15, 29, 0.12)',
        },
        option: {
          minHeight: 40,
          fontSize: '0.875rem',
          '&[aria-selected="true"]': {
            backgroundColor: `${COLORS.softBlue} !important`,
          },
          '&.Mui-focused': {
            backgroundColor: `${COLORS.softBlue} !important`,
          },
        },
      },
    },

    MuiTablePagination: {
      styleOverrides: {
        root: {
          borderTop: `1px solid ${COLORS.softBorder}`,
          color: COLORS.secondaryText,
        },
        toolbar: {
          minHeight: 56,
          paddingLeft: 16,
          paddingRight: 12,
        },
        selectLabel: {
          fontSize: '0.75rem',
        },
        displayedRows: {
          fontSize: '0.75rem',
        },
      },
    },

    MuiCheckbox: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          '&.Mui-focusVisible': {
            outline: `3px solid ${COLORS.softBlueDark}`,
          },
        },
      },
    },

    MuiRadio: {
      styleOverrides: {
        root: {
          '&.Mui-focusVisible': {
            outline: `3px solid ${COLORS.softBlueDark}`,
          },
        },
      },
    },

    MuiAccordion: {
      styleOverrides: {
        root: {
          border: `1px solid ${COLORS.softBorder}`,
          borderRadius: '12px !important',
          backgroundColor: COLORS.paper,
          boxShadow: 'none',
          '&::before': { display: 'none' },
          '& + &': { marginTop: 10 },
        },
      },
    },

    MuiAccordionSummary: {
      styleOverrides: {
        root: {
          minHeight: 52,
          paddingLeft: 18,
          paddingRight: 18,
          '&.Mui-expanded': { minHeight: 52 },
        },
        content: {
          margin: '12px 0',
          '&.Mui-expanded': { margin: '12px 0' },
        },
      },
    },

    MuiTabs: {
      styleOverrides: {
        indicator: {
          height: 3,
          borderRadius: 3,
        },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 44,
          textTransform: 'none',
          fontSize: '0.875rem',
          fontWeight: 600,
        },
      },
    },
  },
});

// Institute colours are used ONLY for the institute badge in the top bar.
// They must not be reused for buttons or status indicators.
export const INSTITUTE_COLORS = {
  SSISM: {
    background: '#c2185b',
    text: '#ffffff',
  },

  SSEC: {
    background: '#546e7a',
    text: '#ffffff',
  },
};

const FALLBACK_COLOR = {
  background: '#616161',
  text: '#ffffff',
};

export function instituteColor(shortCode) {
  return INSTITUTE_COLORS[shortCode] ?? FALLBACK_COLOR;
}
