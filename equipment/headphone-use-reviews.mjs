// Reviewed uses of published headphone specifications in a user-selected chain.
// The general calculator, cable checks and shopping systems have their own gates.
// Fingerprints pin the source record reviewed for this additional use in CI.
export const ownedHeadphoneReviews = {
  'drop-sennheiser-hd-6xx': {use: 'load', fingerprint: 'ec5e32a2'},
  'fiio-ft1-pro': {use: 'demand', fingerprint: '933d9db1'},
  'hifiman-edition-xs': {use: 'load', fingerprint: 'dd2d5e20'},
  'meze-105-aer': {use: 'demand', fingerprint: '165f0b9f'},
  'meze-109-pro': {use: 'demand', fingerprint: '58705f65'},
  'sony-mdr-mv1': {use: 'demand', fingerprint: '4290685a'},
  'sennheiser-hd-550': {use: 'demand', fingerprint: '91c883a2'},
  'sennheiser-hd-660s2': {use: 'demand', fingerprint: 'e0d5146c'},
  'sennheiser-hd-650': {use: 'load', fingerprint: 'ee9b5325'},
  'beyerdynamic-dt-990-pro-250-ohm': {use: 'load', fingerprint: 'f288ebde'},
  'philips-fidelio-x2hr': {use: 'demand', fingerprint: '1b7440b7'},
  'audio-technica-ath-r70x': {use: 'load', fingerprint: '00ea57b7'},
  'sennheiser-hd-490-pro-plus': {use: 'demand', fingerprint: 'ecc2cc89'},
  'hifiman-sundara': {use: 'load', fingerprint: '92076feb'},
  'hifiman-ananda-nano': {use: 'load', fingerprint: '79a8f271'},
};

export function headphoneReferences(record) {
  const fact = key => record?.facts?.[key]?.value ?? null;
  const profile = record?.profiles?.find(item => item.category === 'headphone' &&
    record.id === 'research/headphone/' + item.researchId);
  const review = profile && ownedHeadphoneReviews[profile.researchId];
  const specs = profile?.specifications;
  if (review && specs?.calculationScope === 'comparison_only') {
    return {
      impedance: specs.nominalImpedanceOhms,
      sensitivity: review.use === 'demand' ? specs.sensitivityDb : null,
      basis: review.use === 'demand' ? specs.sensitivityBasis : null,
      conditions: specs.sensitivityConditions || specs.manufacturerSensitivityStatement || ''
    };
  }
  return {impedance: fact('nominalImpedanceOhms'), sensitivity: fact('sensitivityDb'),
    basis: fact('sensitivityBasis'), conditions: ''};
}
