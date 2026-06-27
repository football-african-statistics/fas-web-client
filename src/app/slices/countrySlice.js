import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  selectedCountry: null,
  countries: [],
  searchTerm: '',
};

const countrySlice = createSlice({
  name: 'country',
  initialState,
  reducers: {
    setSelectedCountry: (state, action) => {
      state.selectedCountry = action.payload;
    },
    setCountries: (state, action) => {
      state.countries = action.payload;
    },
    setSearchTerm: (state, action) => {
      state.searchTerm = action.payload;
    },
  },
});

export const { setSelectedCountry, setCountries, setSearchTerm } = countrySlice.actions;
export default countrySlice.reducer;