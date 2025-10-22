from presidio_analyzer import AnalyzerEngine, PatternRecognizer, Pattern
from presidio_anonymizer import AnonymizerEngine
from presidio_analyzer.nlp_engine import NlpEngineProvider
from collections import defaultdict


class PIIMasker:
    """
    PII masker using Microsoft Presidio.
    Leaves PERSON names intact but anonymizes other PII like SSN, phone, email, credit cards.
    """

    def __init__(self):
        # NLP engine
        provider = NlpEngineProvider()
        self.nlp_engine = provider.create_engine()

        # Analyzer & anonymizer
        self.analyzer = AnalyzerEngine(nlp_engine=self.nlp_engine, supported_languages=["en"])
        self.anonymizer = AnonymizerEngine()

        # Custom recognizers
        self._add_custom_recognizers()

        # Placeholder mappings for structured PII
        self.pii_maps = defaultdict(dict)
        self.counters = defaultdict(int)

    def _add_custom_recognizers(self):
        """
        Add structured regex recognizers for SSN, US Phone.
        """
        # US SSN
        ssn_pattern = PatternRecognizer(
            supported_entity="US_SSN",
            patterns=[Pattern(name="SSN", regex=r"\b\d{3}-\d{2}-\d{4}\b", score=0.9)]
        )
        self.analyzer.registry.add_recognizer(ssn_pattern)

        # US Phone
        phone_pattern = PatternRecognizer(
            supported_entity="US_PHONE",
            patterns=[Pattern(
                name="US Phone",
                regex=r"\b(\+?\d{1,2}[-.\s]?)?(\d{3})[-.\s]?(\d{3})[-.\s]?(\d{4})\b",
                score=0.9
            )]
        )
        self.analyzer.registry.add_recognizer(phone_pattern)

        # Optional: add credit card recognizer
        credit_card_pattern = PatternRecognizer(
            supported_entity="CREDIT_CARD",
            patterns=[Pattern(
                name="Credit Card",
                regex=r"\b(?:\d[ -]*?){13,16}\b",
                score=0.9
            )]
        )
        self.analyzer.registry.add_recognizer(credit_card_pattern)

    def _get_placeholder(self, entity_type: str, value: str) -> str:
        """
        Generate consistent placeholders like SSN_1, Phone_1, CreditCard_1.
        """
        if value not in self.pii_maps[entity_type]:
            self.counters[entity_type] += 1
            placeholder = f"{entity_type}_{self.counters[entity_type]}"
            self.pii_maps[entity_type][value] = placeholder
        return self.pii_maps[entity_type][value]

    def mask_pii(self, text: str) -> str:
        """
        Mask all PII except PERSON names.
        """
        results = self.analyzer.analyze(text=text, language="en")

        # Filter out PERSON entities
        results_to_mask = [r for r in results if r.entity_type != "PERSON"]

        # Replace each entity with a consistent placeholder
        anonymized_text = text
        for r in sorted(results_to_mask, key=lambda x: x.start, reverse=True):
            placeholder = self._get_placeholder(r.entity_type, anonymized_text[r.start:r.end])
            anonymized_text = anonymized_text[:r.start] + placeholder + anonymized_text[r.end:]

        return anonymized_text


# if __name__ == "__main__":
#     masker = PIIMasker()

#     sample_text = """
#     My name is Sunil Gundala. Email: sunil.gundala@example.com, Phone: +1 123-456-7890, SSN: 123-45-6789
#     I live in Hyderabad and work at Google. My friend Alice also works there.
#     """

#     print("Original:\n", sample_text)
#     print("\nMasked:\n", masker.mask_pii(sample_text))
