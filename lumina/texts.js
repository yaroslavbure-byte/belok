// Надписи на языке хозяйки телефона.
export const LANGUAGES = { ru: 'Русский', zh: '中文', ja: '日本語', ko: '한국어', en: 'English' };

export const TEXTS = {
  ru: {
    text: 'Текст', shot: 'Скриншот', help: 'Помощь', me: 'Я говорю', friend: 'Собеседник',
    hint: 'Пишите или вставьте сообщение', paste: 'Вставить', copy: 'Копировать', copied: 'Скопировано', share: 'Отправить', clear: 'Стереть',
    pick: 'Выбрать скриншот', pickNote: 'Сделайте скриншот чата и выберите его. Перевод появится под каждым сообщением.', another: 'Другой скриншот', all: 'Перевести всё',
    loading: 'Готовлю распознавание. В первый раз это около 55 МБ, лучше по Wi-Fi…', looking: 'Ищу сообщения…', reading: 'Перевожу… {0} из {1}', done: 'Готово. Нажмите на сообщение, чтобы перевести его отдельно.', nothing: 'Текст для перевода не нашёлся.',
    offline: 'Нет интернета или переводчик не отвечает.', limit: 'Дневной лимит бесплатного перевода исчерпан.', broken: 'Не получилось прочитать картинку.', privacy: 'Скриншоты не покидают телефон. Сервису перевода (Google или MyMemory) уходит только текст.',
    steps: [
      ['Поставить как приложение', ['Откройте эту страницу в Safari.', 'Нажмите «Поделиться» → «На экран „Домой“».', 'Запускайте Lumina с иконки.']],
      ['Перевести прямо в чате', ['Удерживайте чужое сообщение или выделите текст и нажмите «Перевести».', 'Своё: напишите, выделите текст → «Перевести» → «Заменить переводом».', 'Это встроенная функция iPhone. Работает не во всех приложениях.']],
      ['Перевод экрана двойным стуком', ['Приложение «Команды» → «+». Добавьте по порядку: «Снять скриншот», «Извлечь текст из изображения», «Перевести текст», «Показать результат».', '«Настройки» → «Универсальный доступ» → «Касание» → «Касание задней панели» → выберите эту команду.', 'Теперь два стука по спинке iPhone переводят экран в любом приложении.']],
    ],
  },
  zh: {
    text: '文字', shot: '截图', help: '帮助', me: '我的语言', friend: '对方语言',
    hint: '输入或粘贴消息', paste: '粘贴', copy: '拷贝', copied: '已拷贝', share: '发送', clear: '清除',
    pick: '选择截图', pickNote: '把聊天截图后在这里选择，译文会显示在每条消息下面。', another: '换一张截图', all: '全部翻译',
    loading: '正在准备文字识别。首次需下载约 55 MB，建议使用 Wi-Fi…', looking: '正在查找消息…', reading: '翻译中… {0}/{1}', done: '完成。点按某条消息可单独翻译。', nothing: '没有找到需要翻译的文字。',
    offline: '没有网络，或翻译服务没有响应。', limit: '今天的免费翻译额度已用完。', broken: '无法读取这张图片。', privacy: '截图不会离开手机，只有文字会发送给翻译服务（Google 或 MyMemory）。',
    steps: [
      ['像 App 一样使用', ['用 Safari 打开此页面。', '点“共享”→“添加到主屏幕”。', '以后从主屏幕图标打开 Lumina。']],
      ['直接在聊天里翻译', ['长按对方的消息或选中文字，点“翻译”。', '自己写的：输入后选中文字 →“翻译”→“替换为译文”。', '这是 iPhone 自带功能，并非所有 App 都支持。']],
      ['轻点手机背面翻译屏幕', ['打开“快捷指令”→“+”，依次添加：“截屏”“从图像中提取文本”“翻译文本”“显示结果”。', '“设置”→“辅助功能”→“触控”→“轻点背面”→ 选择这个快捷指令。', '之后在任何 App 里轻点背面两下即可翻译屏幕。']],
    ],
  },
  ja: {
    text: 'テキスト', shot: 'スクショ', help: 'ヘルプ', me: '自分の言語', friend: '相手の言語',
    hint: 'メッセージを入力または貼り付け', paste: 'ペースト', copy: 'コピー', copied: 'コピーしました', share: '送る', clear: '消去',
    pick: 'スクリーンショットを選ぶ', pickNote: 'チャットのスクリーンショットを選ぶと、各メッセージの下に翻訳が表示されます。', another: '別のスクショ', all: 'すべて翻訳',
    loading: '文字認識を準備中です。初回は約55 MBをダウンロードするため、Wi-Fiがおすすめです…', looking: 'メッセージを探しています…', reading: '翻訳中… {0}/{1}', done: '完了。メッセージをタップすると個別に翻訳できます。', nothing: '翻訳するテキストが見つかりませんでした。',
    offline: 'インターネットに接続できないか、翻訳サービスが応答していません。', limit: '本日の無料翻訳の上限に達しました。', broken: '画像を読み取れませんでした。', privacy: 'スクリーンショットは端末の外に出ません。翻訳サービス（GoogleまたはMyMemory）に送られるのは文字だけです。',
    steps: [
      ['アプリのように使う', ['Safariでこのページを開きます。', '「共有」→「ホーム画面に追加」をタップします。', '次回からアイコンで開けます。']],
      ['チャットの中で翻訳', ['相手のメッセージを長押し、または文字を選択して「翻訳」をタップします。', '自分の文章：入力して選択 →「翻訳」→「翻訳で置き換え」。', 'iPhoneの標準機能です。対応していないアプリもあります。']],
      ['背面タップで画面を翻訳', ['「ショートカット」→「＋」で順に追加：「スクリーンショットを撮る」「画像からテキストを抽出」「テキストを翻訳」「結果を表示」。', '「設定」→「アクセシビリティ」→「タッチ」→「背面タップ」で、このショートカットを選びます。', '背面を2回たたくと、どのアプリでも画面を翻訳できます。']],
    ],
  },
  ko: {
    text: '텍스트', shot: '스크린샷', help: '도움말', me: '내 언어', friend: '상대방 언어',
    hint: '메시지를 입력하거나 붙여넣으세요', paste: '붙여넣기', copy: '복사', copied: '복사했어요', share: '보내기', clear: '지우기',
    pick: '스크린샷 선택', pickNote: '채팅 화면을 캡처해서 선택하세요. 각 메시지 아래에 번역이 나타나요.', another: '다른 스크린샷', all: '모두 번역',
    loading: '글자 인식을 준비하고 있어요. 처음에는 약 55MB를 받으니 Wi-Fi를 권장해요…', looking: '메시지를 찾는 중…', reading: '번역 중… {0}/{1}', done: '완료. 메시지를 누르면 따로 번역할 수 있어요.', nothing: '번역할 글자를 찾지 못했어요.',
    offline: '인터넷 연결이 없거나 번역 서비스가 응답하지 않아요.', limit: '오늘 무료 번역 한도를 모두 썼어요.', broken: '이미지를 읽지 못했어요.', privacy: '스크린샷은 휴대폰 밖으로 나가지 않아요. 번역 서비스(Google 또는 MyMemory)에는 글자만 전송돼요.',
    steps: [
      ['앱처럼 사용하기', ['Safari에서 이 페이지를 여세요.', '‘공유’ → ‘홈 화면에 추가’를 누르세요.', '다음부터는 아이콘으로 여세요.']],
      ['채팅에서 바로 번역', ['상대방 메시지를 길게 누르거나 글자를 선택하고 ‘번역’을 누르세요.', '내가 쓴 글: 입력 후 선택 → ‘번역’ → ‘번역으로 대치’.', 'iPhone 기본 기능이며 지원하지 않는 앱도 있어요.']],
      ['뒷면 탭으로 화면 번역', ['‘단축어’ 앱 → ‘+’에서 차례로 추가: ‘스크린샷 찍기’, ‘이미지에서 텍스트 추출’, ‘텍스트 번역’, ‘결과 보기’.', '‘설정’ → ‘손쉬운 사용’ → ‘터치’ → ‘뒷면 탭’에서 이 단축어를 선택하세요.', '이제 뒷면을 두 번 두드리면 어떤 앱에서든 화면을 번역해요.']],
    ],
  },
  en: {
    text: 'Text', shot: 'Screenshot', help: 'Help', me: 'I speak', friend: 'They speak',
    hint: 'Type or paste a message', paste: 'Paste', copy: 'Copy', copied: 'Copied', share: 'Send', clear: 'Clear',
    pick: 'Choose a screenshot', pickNote: 'Take a screenshot of the chat and choose it. The translation appears under each message.', another: 'Another screenshot', all: 'Translate all',
    loading: 'Getting text recognition ready. The first time downloads about 55 MB, so Wi-Fi is best…', looking: 'Looking for messages…', reading: 'Translating… {0} of {1}', done: 'Done. Tap a message to translate just that one.', nothing: 'No text to translate was found.',
    offline: 'You are offline, or the translation service is not responding.', limit: 'Today’s free translation limit is used up.', broken: 'Could not read this image.', privacy: 'Screenshots never leave your phone. Only the text goes to the translation service (Google or MyMemory).',
    steps: [
      ['Use it like an app', ['Open this page in Safari.', 'Tap Share → Add to Home Screen.', 'Open Lumina from its icon.']],
      ['Translate right in the chat', ['Hold their message or select the text, then tap Translate.', 'Your own: type it, select it → Translate → Replace with Translation.', 'This is built into iPhone. Some apps do not support it.']],
      ['Translate the screen with a double tap', ['Shortcuts app → “+”. Add in order: Take Screenshot, Extract Text from Image, Translate Text, Show Result.', 'Settings → Accessibility → Touch → Back Tap → choose this shortcut.', 'Now two taps on the back of the iPhone translate the screen in any app.']],
    ],
  },
};
