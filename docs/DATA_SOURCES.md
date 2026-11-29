# Data Sources

## PlantVillage Dataset (Tomato Subset)

- **Source URL**: https://github.com/spMohanty/PlantVillage-Dataset (also hosted on Hugging Face at https://huggingface.co/datasets/mohanty/PlantVillage)
- **Subset Used**:
  - `main` branch: `raw/color/Tomato*` (10 tomato leaf classes)
  - `multicrop` branch: all 38 folders under `raw/color` across 14 crops: Apple (4), Blueberry (1), Cherry (2), Corn/Maize (4), Grape (4), Orange (1), Peach (2), Bell Pepper (2), Potato (3), Raspberry (1), Soybean (1), Squash (1), Strawberry (2), Tomato (10).
- **Note on Hindi Summaries**: Hindi summaries in the 28 new multi-crop knowledge base documents (`knowledge_base/documents/`) are machine-drafted and marked accordingly.
- **License (as stated)**: `cc-by-sa-3.0` (stated in `README_HF.md`; no separate `LICENSE` file is present in the repository, and `README.md` states the repository is an open access repository)
- **Authors**: Sharada Mohanty (`sharada.mohanty@epfl.ch`), Marcel Salathé (`Marcel.Salathe@epfl.ch`), Digital Epidemiology Lab, EPFL
- **Date Downloaded**: 2026-11-28

### Citation

```bibtex
@article{Mohanty_Hughes_Salathé_2016,
    title   = {Using deep learning for image-based plant disease detection},
    volume  = {7},
    DOI     = {10.3389/fpls.2016.01419},
    journal = {Frontiers in Plant Science},
    author  = {Mohanty, Sharada P. and Hughes, David P. and Salathé, Marcel},
    year    = {2016},
    month   = {Sep}
}
```

### Known Limitations

- PlantVillage images are mostly captured under **lab-controlled conditions** (detached single leaves placed on uniform/plain backgrounds with controlled lighting), which differs from real-world field photos with cluttered backgrounds, varying illumination, occlusion, and multiple leaves.

## Open-Meteo (Weather Forecast & Geocoding)

- **Forecast Endpoint**: `https://api.open-meteo.com/v1/forecast`
- **Geocoding Endpoint**: `https://geocoding-api.open-meteo.com/v1/search`
- **Terms & License**: Free for non-commercial use under a fair-use policy (no API key required). Data is licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)** (`https://creativecommons.org/licenses/by/4.0/`).
- **Attribution Requirement**: Apps displaying Open-Meteo data must credit Open-Meteo with a visible link (`Weather data by Open-Meteo.com` -> `https://open-meteo.com/`).
- **Date Verified**: 2026-11-29

### Weather Awareness Rules (`assess_risks`)

- `wet_humid` / `hot_dry` / `rain_soon` flags in `backend/app/services/weather.py` are **generic awareness rules of thumb**, not validated disease-forecasting models.
- Qualitative basis from extension sources:
  - **Fungal & oomycete foliar diseases** (e.g., Early Blight, Late Blight) are favored by high relative humidity, rain, or prolonged leaf wetness (UF/IFAS Ask IFAS, Cornell Vegetables, UC IPM).
  - **Twospotted spider mites** (*Tetranychus urticae*) multiply rapidly in hot, dry weather with low relative humidity (UC IPM Pest Management Guidelines: Tomato).

## Kisan Call Centre (KCC) Helpline

- **Toll-Free Number**: `1800-180-1551` (6:00 AM – 10:00 PM, 7 days a week, 22 languages)
- **Official Source URL**: https://dackkms.gov.in/ (Department of Agriculture & Farmers Welfare, Ministry of Agriculture & Farmers Welfare, Government of India)
- **Date Verified**: 2026-11-29
